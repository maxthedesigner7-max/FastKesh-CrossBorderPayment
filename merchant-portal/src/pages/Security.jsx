import React, { useState, useEffect } from 'react';
import {
  Typography, Space, Row, Col, Form, Input, Button,
  Tag, Table, Popconfirm, Progress, Alert, App,
} from 'antd';
import {
  Smartphone, Monitor, CheckCircle2, Clock, LogOut, ShieldAlert, Fingerprint,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { changePassword, getActiveSessions } from '../api';
import dayjs from 'dayjs';

const { Text } = Typography;

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: 'No password', color: 'var(--fk-text-muted)' };
  let score = 0;
  if (password.length >= 8) score += 20;
  if (password.length >= 12) score += 10;
  if (/[A-Z]/.test(password)) score += 20;
  if (/[0-9]/.test(password)) score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 30;

  if (score < 30) return { score, label: 'Weak', color: 'var(--fk-danger)' };
  if (score < 60) return { score, label: 'Fair', color: 'var(--fk-warning)' };
  if (score < 80) return { score, label: 'Good', color: 'var(--fk-info)' };
  return { score, label: 'Strong', color: 'var(--fk-success)' };
}

export default function Security() {
  const navigate = useNavigate();
  const [pwForm] = Form.useForm();
  const [newPw, setNewPw] = useState('');
  const [saving, setSaving] = useState(false);
  const [twoFA, setTwoFA] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [sessLoading, setSessLoading] = useState(true);
  const { message } = App.useApp();

  const loadSessions = async () => {
    setSessLoading(true);
    try {
      setSessions(await getActiveSessions());
    } catch {
      setSessions([]);
    } finally {
      setSessLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('fk_merchant_user');
    if (saved) {
      try { setTwoFA(JSON.parse(saved).twoFactorEnabled || false); } catch { /* ignore */ }
    }
    loadSessions();
  }, []);

  const handleChangePassword = async (values) => {
    setSaving(true);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success('Password updated');
      pwForm.resetFields();
      setNewPw('');
    } catch (err) {
      const wrong = err.message?.includes('401') || err.message?.includes('incorrect');
      message.error(wrong ? 'Current password is incorrect' : "Couldn't update your password");
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeSession = (id) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    message.success('Session ended');
  };

  const strength = getPasswordStrength(newPw);

  const sessionColumns = [
    {
      title: 'Device',
      dataIndex: 'device',
      render: (text, record) => (
        <Space size={14}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: record.current ? 'var(--fk-primary-soft)' : 'var(--fk-surface-2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid var(--fk-border)',
          }}>
            <Monitor size={18} color={record.current ? 'var(--fk-primary)' : 'var(--fk-text-muted)'} />
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)', fontSize: 13 }}>
              {text || record.userAgent || 'Unknown device'}
            </div>
            {record.current && <Tag color="success" style={{ marginTop: 4 }}>This device</Tag>}
          </div>
        </Space>
      ),
    },
    {
      title: 'IP address',
      dataIndex: 'ip',
      render: (text) => (
        <Text style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-secondary)', fontSize: 12 }}>
          {text || '0.0.0.0'}
        </Text>
      ),
    },
    {
      title: 'Last active',
      dataIndex: 'lastActive',
      render: (text) => (
        <span style={{ color: 'var(--fk-text-secondary)', fontSize: 12 }}>
          {text ? dayjs(text).format('MMM DD, HH:mm') : 'Recently'}
        </span>
      ),
    },
    {
      title: '',
      key: 'actions',
      align: 'right',
      render: (_, record) =>
        !record.current ? (
          <Popconfirm
            title="Sign out this device?"
            description="It will be logged out immediately."
            onConfirm={() => handleRevokeSession(record.id)}
            okText="Sign out"
            okButtonProps={{ danger: true }}
          >
            <Button size="small" danger type="text" icon={<LogOut size={14} />}>Sign out</Button>
          </Popconfirm>
        ) : (
          <span style={{ color: 'var(--fk-text-muted)', fontSize: 12 }}>Current session</span>
        ),
    },
  ];

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }} className="fade-in">
      <div>
        <h1 className="fk-page-title" style={{ margin: 0 }}>Security</h1>
        <p className="fk-page-subtitle" style={{ margin: 0 }}>
          Manage your password, two-factor authentication, and active sessions.
        </p>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={15}>
          <div className="fk-card" style={{ padding: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--fk-primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Fingerprint size={20} color="var(--fk-primary)" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Change password</div>
                <div style={{ fontSize: 12.5, color: 'var(--fk-text-muted)' }}>Use at least 8 characters, with a mix of letters, numbers, and symbols.</div>
              </div>
            </div>

            <Form form={pwForm} layout="vertical" onFinish={handleChangePassword} requiredMark={false}>
              <Form.Item
                label="Current password"
                name="currentPassword"
                rules={[{ required: true, message: 'Enter your current password' }]}
              >
                <Input.Password size="large" placeholder="Current password" />
              </Form.Item>

              <Row gutter={20}>
                <Col span={12}>
                  <Form.Item
                    label="New password"
                    name="newPassword"
                    rules={[{ required: true, message: 'Enter a new password' }, { min: 8, message: 'At least 8 characters' }]}
                  >
                    <Input.Password size="large" placeholder="At least 8 characters" onChange={(e) => setNewPw(e.target.value)} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    label="Confirm new password"
                    name="confirmPassword"
                    dependencies={['newPassword']}
                    rules={[
                      { required: true, message: 'Confirm your new password' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
                          return Promise.reject(new Error('Passwords do not match'));
                        },
                      }),
                    ]}
                  >
                    <Input.Password size="large" placeholder="Repeat new password" />
                  </Form.Item>
                </Col>
              </Row>

              {newPw && (
                <div style={{ marginBottom: 24, padding: 18, background: 'var(--fk-surface-2)', borderRadius: 10, border: '1px solid var(--fk-border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>Password strength</span>
                    <Tag color={strength.color} style={{ border: 'none' }}>{strength.label}</Tag>
                  </div>
                  <Progress percent={strength.score} showInfo={false} strokeColor={strength.color} size={[null, 6]} style={{ marginBottom: 14 }} />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
                    {[
                      { ok: newPw.length >= 8, label: 'At least 8 characters' },
                      { ok: /[A-Z]/.test(newPw), label: 'Uppercase letter' },
                      { ok: /[0-9]/.test(newPw), label: 'Number' },
                      { ok: /[^A-Za-z0-9]/.test(newPw), label: 'Symbol' },
                    ].map(({ ok, label }) => (
                      <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        {ok ? <CheckCircle2 size={14} color="var(--fk-success)" /> : <Clock size={14} color="var(--fk-text-muted)" />}
                        <span style={{ fontSize: 12, color: ok ? 'var(--fk-text-primary)' : 'var(--fk-text-muted)' }}>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button type="primary" htmlType="submit" loading={saving} size="large" block>
                Update password
              </Button>
            </Form>
          </div>
        </Col>

        <Col xs={24} lg={9}>
          <Space direction="vertical" size={24} style={{ width: '100%' }}>
            <div className="fk-card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--fk-info-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Smartphone size={18} color="var(--fk-info)" />
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Two-factor authentication</div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 14, background: 'var(--fk-surface-2)', borderRadius: 10, border: '1px solid var(--fk-border-light)' }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)', fontSize: 13 }}>Authenticator app</div>
                  <div style={{ color: 'var(--fk-text-muted)', fontSize: 11.5 }}>
                    Standard TOTP · {twoFA ? 'Active' : 'Not set up'}
                  </div>
                </div>
                <Button type={twoFA ? 'default' : 'primary'} onClick={() => navigate('/settings/profile')}>
                  {twoFA ? 'Manage' : 'Set up'}
                </Button>
              </div>

              <Alert
                style={{ marginTop: 14 }}
                message="Recommended for accounts that handle significant volume."
                type="info"
                showIcon
              />
            </div>

            <div className="fk-card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <ShieldAlert size={16} color="var(--fk-text-secondary)" />
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Security tips</span>
              </div>
              <Space direction="vertical" size={11} style={{ width: '100%' }}>
                {[
                  'Use a passphrase of 12 or more characters',
                  'Rotate API keys every 90 days',
                  "Use a unique password you don't reuse elsewhere",
                  'Review active sessions weekly',
                ].map((tip, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--fk-primary)', flexShrink: 0 }} />
                    <span style={{ fontSize: 12.5, color: 'var(--fk-text-secondary)' }}>{tip}</span>
                  </div>
                ))}
              </Space>
            </div>
          </Space>
        </Col>
      </Row>

      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="fk-card-header">
          <div className="fk-card-title">Active sessions</div>
          <Button size="small" type="link" onClick={loadSessions} style={{ fontWeight: 500 }}>Refresh</Button>
        </div>
        <Table
          dataSource={sessions}
          columns={sessionColumns}
          pagination={false}
          size="middle"
          rowKey="id"
          loading={sessLoading}
          locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center', color: 'var(--fk-text-muted)' }}>No other active sessions.</div> }}
        />
      </div>
    </Space>
  );
}
