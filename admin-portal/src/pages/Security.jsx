import React, { useState, useEffect } from 'react';
import {
  Typography, Space, Row, Col, Form, Input, Button,
  Tag, Table, Popconfirm, Divider, message, Progress, Alert
} from 'antd';
import {
  Lock, ShieldCheck, Smartphone, Monitor, AlertTriangle,
  CheckCircle2, XCircle, Clock, LogOut
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { changePassword, getActiveSessions, revokeSession } from '../api';

const { Title, Text } = Typography;

// Password strength calculator
function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: '' };
  let score = 0;
  if (password.length >= 8)  score += 20;
  if (password.length >= 12) score += 10;
  if (/[A-Z]/.test(password)) score += 20;
  if (/[0-9]/.test(password)) score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 30;
  if (score < 30)  return { score, label: 'Weak',   color: 'var(--fk-danger)' };
  if (score < 60)  return { score, label: 'Fair',   color: 'var(--fk-warning)' };
  if (score < 80)  return { score, label: 'Good',   color: 'var(--fk-info)' };
  return             { score, label: 'Strong', color: 'var(--fk-success)' };
}

const formatDate = (dateVal) => {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

export default function Security() {
  const navigate = useNavigate();
  const [pwForm]  = Form.useForm();
  const [newPw,   setNewPw]   = useState('');
  const [saving,  setSaving]  = useState(false);
  const [twoFA,   setTwoFA]   = useState(false);
  const [sessions, setSessions]    = useState([]);
  const [sessLoading, setSessLoading] = useState(true);

  const loadSessions = async () => {
    setSessLoading(true);
    try {
      const data = await getActiveSessions();
      setSessions(data);
    } catch {
      message.error("Couldn't load active sessions");
    } finally {
      setSessLoading(false);
    }
  };

  // Load 2FA state from localStorage profile
  useEffect(() => {
    const saved = localStorage.getItem('fk_admin_user');
    if (saved) {
      try { setTwoFA(JSON.parse(saved).twoFactorEnabled || false); } catch { /* stale / malformed cache */ }
    }
    loadSessions();
  }, []);

  const handleChangePassword = async (values) => {
    setSaving(true);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword:     values.newPassword,
      });
      message.success('Password updated.');
      pwForm.resetFields();
      setNewPw('');
    } catch (err) {
      const msg = err.message?.includes('401') || err.message?.includes('incorrect')
        ? 'Current password is incorrect.'
        : "Couldn't update your password";
      message.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await revokeSession(id);
      setSessions(prev => prev.filter(s => s.id !== id));
      message.success('Session revoked');
    } catch {
      message.error("Couldn't revoke that session");
    }
  };

  const strength = getPasswordStrength(newPw);

  const sessionColumns = [
    {
      title: 'Device',
      dataIndex: 'device',
      render: (text, record) => (
        <Space>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: record.current ? 'var(--fk-success-soft)' : 'var(--fk-surface-2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: `1px solid ${record.current ? 'var(--fk-success-soft)' : 'var(--fk-surface-2)'}`,
          }}>
            <Monitor size={17} color={record.current ? 'var(--fk-success)' : 'var(--fk-text-muted)'} />
          </div>
          <div>
            <Text strong style={{ color: 'var(--fk-text-primary)', fontSize: 13 }}>{text}</Text>
            {record.current && (
              <Tag color="success" style={{ marginLeft: 8, fontSize: 11, borderRadius: 10, fontWeight: 600 }}>Current</Tag>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: 'IP address',
      dataIndex: 'ip',
      render: text => <Text style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-muted)' }}>{text}</Text>,
    },
    {
      title: 'Last active',
      dataIndex: 'lastActive',
      render: text => (
        <Space size={6}>
          <Clock size={13} color="var(--fk-text-muted)" />
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>{formatDate(text)}</Text>
        </Space>
      ),
    },
    {
      title: '',
      align: 'right',
      key: 'actions',
      render: (_, record) =>
        !record.current ? (
          <Popconfirm
            title="Revoke this session?"
            description="The user will be logged out on that device."
            onConfirm={() => handleRevokeSession(record.id)}
            okText="Revoke"
            okButtonProps={{ danger: true }}
          >
            <Button size="small" danger icon={<LogOut size={13} />} style={{ fontWeight: 600, borderRadius: 6 }}>Revoke</Button>
          </Popconfirm>
        ) : (
          <Tag color="success">Active</Tag>
        ),
    },
  ];

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 className="fk-page-title" style={{ margin: 0 }}>Security</h1>
        <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
          Manage your password, two-factor authentication, and active sessions.
        </Text>
      </div>

      <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
        {/* ── Change password ── */}
        <Col xs={24} lg={12}>
          <div className="fk-card" style={{ padding: 28, height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--fk-info-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={20} color="var(--fk-info)" />
              </div>
              <div>
                <Title level={5} style={{ margin: 0, color: 'var(--fk-text-primary)', fontWeight: 600 }}>Change password</Title>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Choose a strong, unique password</Text>
              </div>
            </div>

            <Form form={pwForm} layout="vertical" onFinish={handleChangePassword} requiredMark={false}>
              <Form.Item
                label="Current password"
                name="currentPassword"
                rules={[{ required: true, message: 'Enter your current password' }]}
              >
                <Input.Password size="large" style={{ borderRadius: 8 }} placeholder="••••••••" />
              </Form.Item>

              <Form.Item
                label="New password"
                name="newPassword"
                rules={[
                  { required: true, message: 'Enter a new password' },
                  { min: 8, message: 'Must be at least 8 characters' },
                ]}
              >
                <Input.Password size="large" style={{ borderRadius: 8 }} placeholder="At least 8 characters" onChange={e => setNewPw(e.target.value)} />
              </Form.Item>

              {/* Password strength indicator */}
              {newPw && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Password strength</Text>
                    <Text style={{ fontSize: 12, fontWeight: 600, color: strength.color }}>{strength.label}</Text>
                  </div>
                  <Progress percent={strength.score} showInfo={false} strokeColor={strength.color} trailColor="var(--fk-surface-2)" size={['100%', 6]} />
                  <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                    {[
                      { ok: newPw.length >= 8,         label: '8+ chars' },
                      { ok: /[A-Z]/.test(newPw),       label: 'Uppercase' },
                      { ok: /[0-9]/.test(newPw),       label: 'Number' },
                      { ok: /[^A-Za-z0-9]/.test(newPw), label: 'Symbol' },
                    ].map(({ ok, label }) => (
                      <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {ok ? <CheckCircle2 size={13} color="var(--fk-success)" /> : <XCircle size={13} color="var(--fk-border)" />}
                        <Text style={{ fontSize: 12, color: ok ? 'var(--fk-success)' : 'var(--fk-text-muted)', fontWeight: 500 }}>{label}</Text>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Form.Item
                label="Confirm new password"
                name="confirmPassword"
                dependencies={['newPassword']}
                rules={[
                  { required: true, message: 'Please confirm your new password' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
                      return Promise.reject(new Error('Passwords do not match'));
                    },
                  }),
                ]}
              >
                <Input.Password size="large" style={{ borderRadius: 8 }} placeholder="Repeat new password" />
              </Form.Item>

              <Button type="primary" htmlType="submit" loading={saving} size="large" block style={{ borderRadius: 8, fontWeight: 600 }}>
                Update password
              </Button>
            </Form>
          </div>
        </Col>

        {/* ── Two-factor authentication ── */}
        <Col xs={24} lg={12}>
          <div className="fk-card" style={{ padding: 28, height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--fk-success-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Smartphone size={20} color="var(--fk-success)" />
              </div>
              <div>
                <Title level={5} style={{ margin: 0, color: 'var(--fk-text-primary)', fontWeight: 600 }}>Two-factor authentication</Title>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Add an extra layer of security</Text>
              </div>
            </div>

            {twoFA
              ? <Alert message={<span style={{ fontWeight: 600 }}>Two-factor is on</span>} type="success" showIcon icon={<ShieldCheck size={16} />} style={{ borderRadius: 8, marginBottom: 20 }} />
              : <Alert message={<span style={{ fontWeight: 600 }}>Two-factor is off</span>} description="Add an authenticator app to require a code at sign-in." type="warning" showIcon icon={<AlertTriangle size={16} />} style={{ borderRadius: 8, marginBottom: 20 }} />
            }

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', background: 'var(--fk-surface-2)', borderRadius: 8, border: '1px solid var(--fk-border-light)', marginBottom: 20 }}>
              <div>
                <Text strong style={{ color: 'var(--fk-text-primary)', display: 'block' }}>Authenticator app</Text>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Google Authenticator, Authy, etc. — set up from your profile.</Text>
              </div>
              <Button type={twoFA ? 'default' : 'primary'} onClick={() => navigate('/settings/profile')} style={{ borderRadius: 8, fontWeight: 600 }}>
                {twoFA ? 'Manage' : 'Set up'}
              </Button>
            </div>

            {twoFA && (
              <div style={{ padding: '16px', background: 'var(--fk-success-soft)', borderRadius: 8, marginBottom: 16 }}>
                <Text style={{ fontSize: 13, color: 'var(--fk-text-secondary)', fontWeight: 500 }}>
                  Your authenticator app generates a code when you sign in.
                </Text>
              </div>
            )}

            <Divider style={{ margin: '24px 0', borderColor: 'var(--fk-border-light)' }} />

            <div style={{ padding: '16px 20px', background: 'var(--fk-surface-2)', borderRadius: 8, border: '1px solid var(--fk-border-light)' }}>
              <Title level={5} style={{ margin: '0 0 12px', color: 'var(--fk-text-primary)', fontSize: 14, fontWeight: 600 }}>Tips</Title>
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                {[
                  'Use a password manager to generate strong passwords',
                  'Turn on two-factor for the strongest protection',
                  'Review active sessions regularly',
                  'Never share your credentials with anyone',
                ].map((tip, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <CheckCircle2 size={14} color="var(--fk-success)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <Text style={{ fontSize: 13, color: 'var(--fk-text-secondary)', fontWeight: 500 }}>{tip}</Text>
                  </div>
                ))}
              </Space>
            </div>
          </div>
        </Col>
      </Row>

      {/* ── Active sessions ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--fk-warning-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Monitor size={20} color="var(--fk-warning)" />
            </div>
            <div>
              <Title level={5} style={{ margin: 0, color: 'var(--fk-text-primary)', fontWeight: 600 }}>Active sessions</Title>
              <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>{sessions.length} device{sessions.length !== 1 ? 's' : ''} signed in</Text>
            </div>
          </div>
          <Button onClick={loadSessions} style={{ borderRadius: 8 }}>Refresh</Button>
        </div>

        <Table
          rowKey="id"
          dataSource={sessions}
          columns={sessionColumns}
          loading={sessLoading}
          pagination={false}
          size="middle"
        />
      </div>
    </div>
  );
}
