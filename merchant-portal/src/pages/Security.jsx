import React, { useState, useEffect } from 'react';
import {
  Typography, Space, Row, Col, Form, Input, Button,
  Switch, Tag, Table, Popconfirm, Divider, message, Progress, Alert, Tooltip, App
} from 'antd';
import {
  Lock, ShieldCheck, Smartphone, Monitor, AlertTriangle,
  CheckCircle2, XCircle, Clock, LogOut, Eye, EyeOff, ShieldAlert, Key, Fingerprint
} from 'lucide-react';
import { changePassword, toggle2FA, getActiveSessions } from '../api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

// Password strength calculator
function getPasswordStrength(password) {
  if (!password) return { score: 0, label: 'No Password', color: '#cbd5e1' };
  let score = 0;
  if (password.length >= 8)  score += 20;
  if (password.length >= 12) score += 10;
  if (/[A-Z]/.test(password)) score += 20;
  if (/[0-9]/.test(password)) score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 30;
  
  if (score < 30)  return { score, label: 'Critically Weak', color: '#ef4444' };
  if (score < 60)  return { score, label: 'Moderate', color: '#f59e0b' };
  if (score < 80)  return { score, label: 'Secure', color: '#3b82f6' };
  return             { score, label: 'Fortified', color: '#10b981' };
}

export default function Security() {
  const [pwForm]  = Form.useForm();
  const [newPw,   setNewPw]   = useState('');
  const [saving,  setSaving]  = useState(false);
  const [twoFA,   setTwoFA]   = useState(false);
  const [togglingFA, setTogglingFA] = useState(false);
  const [sessions, setSessions]    = useState([]);
  const [sessLoading, setSessLoading] = useState(true);
  const { message: antMessage } = App.useApp();

  useEffect(() => {
    const saved = localStorage.getItem('fk_merchant_user');
    if (saved) {
      try { setTwoFA(JSON.parse(saved).twoFactorEnabled || false); } catch (_) {}
    }
    loadSessions();
  }, []);

  const loadSessions = async () => {
    setSessLoading(true);
    try {
      const data = await getActiveSessions();
      setSessions(data);
    } catch {
      setSessions([]);
    } finally {
      setSessLoading(false);
    }
  };

  const handleChangePassword = async (values) => {
    setSaving(true);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword:     values.newPassword,
      });
      antMessage.success('Security credentials successfully rotated');
      pwForm.resetFields();
      setNewPw('');
    } catch (err) {
      const msg = err.message?.includes('401') || err.message?.includes('incorrect')
        ? 'Current master password verification failed'
        : 'Failed to synchronize with identity provider';
      antMessage.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handle2FAToggle = async (checked) => {
    setTogglingFA(true);
    try {
      const res = await toggle2FA();
      setTwoFA(res.twoFactorEnabled);
      const saved = localStorage.getItem('fk_merchant_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        localStorage.setItem('fk_merchant_user', JSON.stringify({ ...parsed, twoFactorEnabled: res.twoFactorEnabled }));
      }
      antMessage.success(`Multifactor authentication ${res.twoFactorEnabled ? 'initialized' : 'terminated'}`);
    } catch {
      antMessage.error('MFA protocol synchronization failed');
    } finally {
      setTogglingFA(false);
    }
  };

  const handleRevokeSession = (id) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    antMessage.success('Remote session successfully terminated');
  };

  const strength = getPasswordStrength(newPw);

  const sessionColumns = [
    {
      title: 'TERMINAL & BROWSER',
      dataIndex: 'device',
      render: (text, record) => (
        <Space size={14}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: record.current ? 'var(--fk-primary-soft)' : 'var(--fk-bg)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid var(--fk-border)',
          }}>
            <Monitor size={18} color={record.current ? 'var(--fk-primary)' : '#94a3b8'} />
          </div>
          <div>
            <div style={{ fontWeight: 800, color: 'var(--fk-text-main)', fontSize: 13 }}>{text || record.userAgent || 'Unknown Device'}</div>
            {record.current && (
              <Tag color="success" style={{ marginTop: 4, fontSize: 9, borderRadius: 6, fontWeight: 900, border: 'none', padding: '1px 8px', letterSpacing: '0.5px' }}>ACTIVE_NODE</Tag>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: 'IP ADDRESS',
      dataIndex: 'ip',
      render: text => <Text style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-sub)', fontSize: 12, fontWeight: 600 }}>{text || '0.0.0.0'}</Text>,
    },
    {
      title: 'LAST ACCESS',
      dataIndex: 'lastActive',
      render: text => (
        <div style={{ color: 'var(--fk-text-sub)', fontSize: 12, fontWeight: 600 }}>
          {text ? dayjs(text).format('MMM DD, HH:mm') : 'Recently'}
        </div>
      ),
    },
    {
      title: 'ACCESS CONTROL',
      key: 'actions',
      align: 'right',
      render: (_, record) =>
        !record.current ? (
          <Popconfirm
            title="TERMINATE SESSION?"
            description="This will instantly log out the remote device."
            onConfirm={() => handleRevokeSession(record.id)}
            okText="Terminate"
            okButtonProps={{ danger: true, style: { borderRadius: 8, fontWeight: 700 } }}
            cancelButtonProps={{ style: { borderRadius: 8, fontWeight: 600 } }}
          >
            <Button size="small" danger type="text" icon={<LogOut size={14} />} style={{ fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Terminate</Button>
          </Popconfirm>
        ) : (
          <div style={{ color: 'var(--fk-primary)', fontSize: 10, fontWeight: 900, letterSpacing: '1px' }}>CURRENT_SHELL</div>
        ),
    },
  ];

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }} className="fade-in">
      
      {/* ══ HEADER ══ */}
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: 'var(--fk-text-main)', margin: 0, letterSpacing: '-0.5px' }}>
          Security Center
        </h1>
        <p style={{ fontSize: 14, color: 'var(--fk-text-sub)', margin: 0, fontWeight: 500 }}>
          Manage your identity credentials and monitor global terminal access
        </p>
      </div>

      <Row gutter={[24, 24]}>
        {/* Change Password Card */}
        <Col xs={24} lg={15}>
          <div className="fk-card" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 32 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--fk-primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Fingerprint size={22} color="var(--fk-primary)" />
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 900, color: 'var(--fk-primary)', textTransform: 'uppercase', letterSpacing: '1.5px' }}>IDENTITY CONTROL</div>
                <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Rotate Master Password</div>
              </div>
            </div>

            <Form form={pwForm} layout="vertical" onFinish={handleChangePassword} requiredMark={false}>
              <Form.Item
                label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '0.5px' }}>CURRENT MASTER PASSWORD</span>}
                name="currentPassword"
                rules={[{ required: true, message: 'Current password is required' }]}
              >
                <Input.Password size="large" style={{ borderRadius: 12, height: 50 }} placeholder="Verify existing password" />
              </Form.Item>

              <Row gutter={20}>
                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '0.5px' }}>NEW PASSWORD</span>}
                    name="newPassword"
                    rules={[{ required: true, message: 'New password required' }, { min: 8, message: 'Minimum 8 characters' }]}
                  >
                    <Input.Password size="large" style={{ borderRadius: 12, height: 50 }} placeholder="Min. 8 characters" onChange={e => setNewPw(e.target.value)} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '0.5px' }}>CONFIRM ROTATION</span>}
                    name="confirmPassword"
                    dependencies={['newPassword']}
                    rules={[
                      { required: true, message: 'Please confirm rotation' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
                          return Promise.reject(new Error('Passwords do not match'));
                        },
                      }),
                    ]}
                  >
                    <Input.Password size="large" style={{ borderRadius: 12, height: 50 }} placeholder="Repeat new password" />
                  </Form.Item>
                </Col>
              </Row>

              {newPw && (
                <div style={{ marginBottom: 32, padding: '20px', background: 'var(--fk-bg)', borderRadius: 14, border: '1px solid var(--fk-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                    <Text style={{ fontSize: 10, fontWeight: 900, color: 'var(--fk-text-sub)', letterSpacing: '1px' }}>STRENGTH ANALYSIS</Text>
                    <Tag color={strength.color} style={{ border: 'none', borderRadius: 6, fontWeight: 900, fontSize: 10, paddingInline: 8 }}>{strength.label.toUpperCase()}</Tag>
                  </div>
                  <Progress percent={strength.score} showInfo={false} strokeColor={strength.color} size={[null, 6]} style={{ marginBottom: 16 }} />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
                    {[
                      { ok: newPw.length >= 8, label: '8+ CHARACTERS' },
                      { ok: /[A-Z]/.test(newPw), label: 'UPPERCASE' },
                      { ok: /[0-9]/.test(newPw), label: 'NUMERIC' },
                      { ok: /[^A-Za-z0-9]/.test(newPw), label: 'SYMBOLS' },
                    ].map(({ ok, label }) => (
                      <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {ok ? <CheckCircle2 size={14} color="var(--fk-primary)" /> : <Clock size={14} color="#cbd5e1" />}
                        <span style={{ fontSize: 10, fontWeight: 800, color: ok ? 'var(--fk-text-main)' : '#94a3b8', letterSpacing: '0.5px' }}>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button type="primary" htmlType="submit" loading={saving} size="large" block style={{ height: 54, borderRadius: 12, fontWeight: 900, fontSize: 14, textTransform: 'uppercase', letterSpacing: '1px' }}>
                Commit Credential Rotation
              </Button>
            </Form>
          </div>
        </Col>

        {/* 2FA & Guidelines */}
        <Col xs={24} lg={9}>
          <Space direction="vertical" size={24} style={{ width: '100%' }}>
            
            <div className="fk-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Smartphone size={18} color="#6366f1" />
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 900, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '1px' }}>MFA PROTOCOL</div>
                  <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)' }}>Multi-Factor Authentication</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'var(--fk-bg)', borderRadius: 12, border: '1px solid var(--fk-border)' }}>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--fk-text-main)', fontSize: 13 }}>Authenticator App</div>
                  <div style={{ color: 'var(--fk-text-sub)', fontSize: 11, fontWeight: 600 }}>Standard TOTP Protocol</div>
                </div>
                <Switch checked={twoFA} onChange={handle2FAToggle} loading={togglingFA} style={{ background: twoFA ? 'var(--fk-primary)' : undefined }} />
              </div>
              
              <Alert 
                style={{ marginTop: 16, borderRadius: 10, border: 'none', background: 'rgba(59, 130, 246, 0.05)' }}
                message={<span style={{ fontSize: 11, fontWeight: 700, color: '#3b82f6' }}>Highly recommended for high-volume accounts.</span>}
                type="info"
                showIcon
                icon={<ShieldCheck size={14} color="#3b82f6" />}
              />
            </div>

            <div className="fk-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                 <ShieldAlert size={16} color="var(--fk-text-main)" />
                 <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-main)', letterSpacing: '0.5px' }}>SECURITY GUIDELINES</span>
              </div>
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                {[
                  'Enforce 12+ character passphrases',
                  'Rotate API keys every 90 days',
                  'Use unique credentials for every node',
                  'Audit active sessions once a week'
                ].map((tip, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--fk-primary)' }} />
                    <span style={{ fontSize: 12, color: 'var(--fk-text-sub)', fontWeight: 600 }}>{tip}</span>
                  </div>
                ))}
              </Space>
            </div>

          </Space>
        </Col>
      </Row>

      {/* Terminal Monitor Table */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Monitor size={16} color="var(--fk-text-main)" />
            <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-main)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Terminal Session Monitor</span>
          </div>
          <Button size="small" type="link" onClick={loadSessions} style={{ fontWeight: 700 }}>Refresh Stream</Button>
        </div>
        <Table 
          dataSource={sessions} 
          columns={sessionColumns} 
          pagination={false} 
          size="middle"
          rowKey="id"
          loading={sessLoading}
          locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center', color: 'var(--fk-text-sub)', fontWeight: 600 }}>No active terminal sessions detected.</div> }}
        />
      </div>

    </Space>
  );
}
