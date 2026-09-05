import React, { useState, useEffect } from 'react';
import {
  Typography, Space, Row, Col, Form, Input, Button,
  Switch, Tag, Table, Popconfirm, Divider, message, Progress, Alert
} from 'antd';
import {
  Lock, ShieldCheck, Smartphone, Monitor, AlertTriangle,
  CheckCircle2, XCircle, Clock, LogOut
} from 'lucide-react';
import { changePassword, toggle2FA, getActiveSessions, revokeSession } from '../api';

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
  if (score < 30)  return { score, label: 'Weak',   color: '#ef4444' };
  if (score < 60)  return { score, label: 'Fair',   color: '#f59e0b' };
  if (score < 80)  return { score, label: 'Good',   color: '#3b82f6' };
  return             { score, label: 'Strong', color: '#10b981' };
}

const formatDate = (dateVal) => {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

export default function Security() {
  const [pwForm]  = Form.useForm();
  const [newPw,   setNewPw]   = useState('');
  const [saving,  setSaving]  = useState(false);
  const [twoFA,   setTwoFA]   = useState(false);
  const [togglingFA, setTogglingFA] = useState(false);
  const [sessions, setSessions]    = useState([]);
  const [sessLoading, setSessLoading] = useState(true);

  // Load 2FA state from localStorage profile
  useEffect(() => {
    const saved = localStorage.getItem('fk_admin_user');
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
      message.error('Failed to load active sessions');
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
      message.success('Password changed successfully!');
      pwForm.resetFields();
      setNewPw('');
    } catch (err) {
      const msg = err.message?.includes('401') || err.message?.includes('incorrect')
        ? 'Current password is incorrect.'
        : 'Failed to change password. Please try again.';
      message.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handle2FAToggle = async (checked) => {
    setTogglingFA(true);
    try {
      const res = await toggle2FA();
      setTwoFA(res.twoFactorEnabled);
      // Update localStorage
      const saved = localStorage.getItem('fk_admin_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        localStorage.setItem('fk_admin_user', JSON.stringify({ ...parsed, twoFactorEnabled: res.twoFactorEnabled }));
      }
      message.success(`Two-factor authentication ${res.twoFactorEnabled ? 'enabled' : 'disabled'}`);
    } catch {
      message.error('Failed to toggle 2FA. Is the backend running?');
    } finally {
      setTogglingFA(false);
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await revokeSession(id);
      setSessions(prev => prev.filter(s => s.id !== id));
      message.success('Session revoked');
    } catch (err) {
      message.error('Failed to revoke session');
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
            background: record.current ? '#f0fdf4' : '#f8fafc',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: `1px solid ${record.current ? '#86efac' : '#f1f5f9'}`,
          }}>
            <Monitor size={17} color={record.current ? '#10b981' : '#94a3b8'} />
          </div>
          <div>
            <Text strong style={{ color: 'var(--fk-text-primary)', fontSize: 13 }}>{text}</Text>
            {record.current && (
              <Tag color="success" style={{ marginLeft: 8, fontSize: 11, borderRadius: 10, fontWeight: 700 }}>CURRENT</Tag>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: 'IP Address',
      dataIndex: 'ip',
      render: text => <Text style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-muted)' }}>{text}</Text>,
    },
    {
      title: 'Last Active',
      dataIndex: 'lastActive',
      render: text => (
        <Space size={6}>
          <Clock size={13} color="#94a3b8" />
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
          <Tag style={{ color: '#10b981', borderColor: '#86efac', background: '#f0fdf4', fontWeight: 600 }}>Active</Tag>
        ),
    },
  ];

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 20 }}>
          Security & Authentication
        </Title>
        <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
          Manage your password, two-factor authentication, and active sessions.
        </Text>
      </div>

      <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
        {/* ── Change Password ── */}
        <Col xs={24} lg={12}>
          <div className="fk-card" style={{ padding: 28, height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={20} color="#3b82f6" />
              </div>
              <div>
                <Title level={5} style={{ margin: 0, color: 'var(--fk-text-primary)', fontWeight: 700 }}>Change Password</Title>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Choose a strong, unique password</Text>
              </div>
            </div>

            <Form form={pwForm} layout="vertical" onFinish={handleChangePassword} requiredMark={false}>
              <Form.Item
                label={<span style={{ fontWeight: 600, color: 'var(--fk-text-secondary)' }}>Current Password</span>}
                name="currentPassword"
                rules={[{ required: true, message: 'Enter your current password' }]}
              >
                <Input.Password size="large" style={{ borderRadius: 8 }} placeholder="••••••••" />
              </Form.Item>

              <Form.Item
                label={<span style={{ fontWeight: 600, color: 'var(--fk-text-secondary)' }}>New Password</span>}
                name="newPassword"
                rules={[
                  { required: true, message: 'Enter a new password' },
                  { min: 8, message: 'Must be at least 8 characters' },
                ]}
              >
                <Input.Password size="large" style={{ borderRadius: 8 }} placeholder="Min. 8 characters" onChange={e => setNewPw(e.target.value)} />
              </Form.Item>

              {/* Password Strength Indicator */}
              {newPw && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Password strength</Text>
                    <Text style={{ fontSize: 12, fontWeight: 700, color: strength.color }}>{strength.label}</Text>
                  </div>
                  <Progress percent={strength.score} showInfo={false} strokeColor={strength.color} trailColor="#f1f5f9" size={['100%', 6]} />
                  <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                    {[
                      { ok: newPw.length >= 8,         label: '8+ chars' },
                      { ok: /[A-Z]/.test(newPw),       label: 'Uppercase' },
                      { ok: /[0-9]/.test(newPw),       label: 'Number' },
                      { ok: /[^A-Za-z0-9]/.test(newPw), label: 'Symbol' },
                    ].map(({ ok, label }) => (
                      <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {ok ? <CheckCircle2 size={13} color="#10b981" /> : <XCircle size={13} color="#cbd5e1" />}
                        <Text style={{ fontSize: 12, color: ok ? '#10b981' : '#94a3b8', fontWeight: 500 }}>{label}</Text>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Form.Item
                label={<span style={{ fontWeight: 600, color: 'var(--fk-text-secondary)' }}>Confirm New Password</span>}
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
                Update Password
              </Button>
            </Form>
          </div>
        </Col>

        {/* ── Two-Factor Authentication ── */}
        <Col xs={24} lg={12}>
          <div className="fk-card" style={{ padding: 28, height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Smartphone size={20} color="#10b981" />
              </div>
              <div>
                <Title level={5} style={{ margin: 0, color: 'var(--fk-text-primary)', fontWeight: 700 }}>Two-Factor Authentication</Title>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Add an extra layer of security</Text>
              </div>
            </div>

            {twoFA
              ? <Alert message={<span style={{ fontWeight: 600 }}>2FA is currently ENABLED</span>} type="success" showIcon icon={<ShieldCheck size={16} />} style={{ borderRadius: 8, marginBottom: 20 }} />
              : <Alert message={<span style={{ fontWeight: 600 }}>2FA is currently DISABLED</span>} description="Your account is less secure. Enable it to require a token during login." type="warning" showIcon icon={<AlertTriangle size={16} />} style={{ borderRadius: 8, marginBottom: 20 }} />
            }

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', background: 'var(--fk-surface-2)', borderRadius: 8, border: '1px solid var(--fk-border-light)', marginBottom: 20 }}>
              <div>
                <Text strong style={{ color: 'var(--fk-text-primary)', display: 'block' }}>Authenticator App</Text>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Google Authenticator, Authy, etc.</Text>
              </div>
              <Switch checked={twoFA} onChange={handle2FAToggle} loading={togglingFA} />
            </div>

            {twoFA && (
              <div style={{ padding: '16px', background: '#f0fdf4', borderRadius: 8, border: '1px solid #86efac', marginBottom: 16 }}>
                <Text style={{ fontSize: 13, color: '#166534', fontWeight: 500 }}>
                  ✅ TOTP is active. Use your authenticator app to generate codes when prompted at login.
                </Text>
              </div>
            )}

            <Divider style={{ margin: '24px 0', borderColor: 'var(--fk-border-light)' }} />

            <div style={{ padding: '16px 20px', background: 'var(--fk-surface-2)', borderRadius: 8, border: '1px solid var(--fk-border-light)' }}>
              <Title level={5} style={{ margin: '0 0 12px', color: 'var(--fk-text-primary)', fontSize: 14, fontWeight: 700 }}>Security Recommendations</Title>
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                {[
                  'Use a password manager to generate strong passwords',
                  'Enable 2FA for maximum account security',
                  'Review active sessions regularly',
                  'Never share your credentials with anyone',
                ].map((tip, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <CheckCircle2 size={14} color="#10b981" style={{ marginTop: 2, flexShrink: 0 }} />
                    <Text style={{ fontSize: 13, color: 'var(--fk-text-secondary)', fontWeight: 500 }}>{tip}</Text>
                  </div>
                ))}
              </Space>
            </div>
          </div>
        </Col>
      </Row>

      {/* ── Active Sessions ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '24px 28px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Monitor size={20} color="#f97316" />
            </div>
            <div>
              <Title level={5} style={{ margin: 0, color: 'var(--fk-text-primary)', fontWeight: 700 }}>Active Sessions</Title>
              <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>{sessions.length} device{sessions.length !== 1 ? 's' : ''} signed in</Text>
            </div>
          </div>
          <Button onClick={loadSessions} style={{ borderRadius: 8 }}>Refresh List</Button>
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