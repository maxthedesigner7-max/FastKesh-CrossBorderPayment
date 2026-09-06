import React, { useEffect, useState } from 'react';
import {
  Typography, Space, Row, Col, Avatar, Tag, Divider,
  Form, Input, Button, Select, App, Spin, Tooltip, Timeline, Tabs, Table, Modal, Alert
} from 'antd';
import { 
  User, Mail, ShieldCheck, Smartphone, Globe, Clock, Calendar, Edit3, 
  Activity, Shield, Lock, Laptop, LogOut, Key, CheckCircle2, AlertTriangle, Fingerprint
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  getProfile, updateProfile, getAdminLogs,
  getActiveSessions, revokeSession, setupMfa, verifyMfa, disableMfa
} from '../api';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';

const { Title, Text } = Typography;

const TIMEZONES = [
  'UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
  'Europe/London', 'Europe/Paris', 'Asia/Dubai',
  'Asia/Dhaka', 'Asia/Singapore', 'Asia/Tokyo',
  'Australia/Sydney',
];
const LANGUAGES = [
  { value: 'en', label: '🇬🇧 English' },
  { value: 'ar', label: '🇸🇦 Arabic' },
  { value: 'bn', label: '🇧🇩 Bengali' },
];

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

export default function Profile() {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logs, setLogs] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  
  // MFA States
  const [mfaModalVisible, setMfaModalVisible] = useState(false);
  const [mfaData, setMfaData] = useState(null);
  const [mfaLoading, setMfaLoading] = useState(false);
  const [mfaCode, setMfaCode] = useState('');

  const loadProfile = () => {
    Promise.all([
      getProfile(),
      getAdminLogs().catch(() => [])
    ])
      .then(([data, logsData]) => {
        setProfile(data);
        setProfile(data);
        setLogs(Array.isArray(logsData) ? logsData : []);
      })
      .catch((err) => {
        message.error('Failed to load profile');
      })
      .finally(() => setLoading(false));
  };

  const loadSessions = async () => {
    setSessionsLoading(true);
    try {
      const data = await getActiveSessions();
      setSessions(data);
    } catch (err) {
      message.error('Failed to load active sessions');
    } finally {
      setSessionsLoading(false);
    }
  };

  useEffect(() => { 
    loadProfile();
    loadSessions();
  }, []);

  useEffect(() => {
    if (profile) {
      form.setFieldsValue({
        fullName: profile.fullName,
        phone:    profile.phone,
        timezone: profile.timezone || 'UTC',
        language: profile.language || 'en',
      });
    }
  }, [profile, form]);

  const handleSave = async (values) => {
    setSaving(true);
    try {
      const updated = await updateProfile({
        fullName: values.fullName,
        phone:    values.phone || '',
        timezone: values.timezone || 'UTC',
        language: values.language || 'en',
      });
      setProfile(prev => ({ ...prev, ...updated }));
      message.success('Profile updated successfully!');
    } catch (err) {
      message.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await revokeSession(id);
      message.success('Session revoked successfully');
      loadSessions();
    } catch (err) {
      message.error('Failed to revoke session');
    }
  };

  const handleSetupMfa = async () => {
    setMfaLoading(true);
    try {
      const data = await setupMfa();
      setMfaData(data);
      setMfaModalVisible(true);
    } catch (err) {
      message.error('Failed to initiate MFA setup');
    } finally {
      setMfaLoading(false);
    }
  };

  const handleVerifyMfa = async () => {
    if (!mfaCode) return;
    setMfaLoading(true);
    try {
      await verifyMfa(mfaCode);
      message.success('MFA enabled successfully!');
      setMfaModalVisible(false);
      setMfaCode('');
      loadProfile();
    } catch (err) {
      message.error('Invalid MFA code. Please try again.');
    } finally {
      setMfaLoading(false);
    }
  };

  const handleDisableMfa = async () => {
    Modal.confirm({
      title: 'Disable 2FA?',
      content: 'Disabling two-factor authentication will decrease your account security. Are you sure?',
      okText: 'Yes, Disable',
      okType: 'danger',
      onOk: async () => {
        try {
          await disableMfa();
          message.success('MFA disabled');
          loadProfile();
        } catch (err) {
          message.error('Failed to disable MFA');
        }
      }
    });
  };

  const items = [
    {
      key: 'info',
      label: <Space><User size={16}/>Basic Info</Space>,
      children: (
        <div style={{ padding: '20px 0' }}>
          <Form form={form} layout="vertical" onFinish={handleSave} requiredMark={false}>
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item label="Full Name" name="fullName" rules={[{ required: true }]}>
                  <Input prefix={<User size={15} color="#94a3b8" />} size="large" className="fk-input-modern" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Email Address">
                  <Input prefix={<Mail size={15} color="#94a3b8" />} value={profile?.email} disabled size="large" className="fk-input-modern" style={{ background: 'var(--fk-surface-2)' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Phone Number" name="phone">
                  <Input prefix={<Smartphone size={15} color="#94a3b8" />} size="large" className="fk-input-modern" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Timezone" name="timezone">
                  <Select size="large" className="fk-input-modern" options={TIMEZONES.map(tz => ({ value: tz, label: tz }))} showSearch />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Language" name="language">
                  <Select size="large" className="fk-input-modern" options={LANGUAGES} />
                </Form.Item>
              </Col>
            </Row>
            <Button type="primary" htmlType="submit" loading={saving} size="large" style={{ marginTop: 20, borderRadius: 8, background: 'var(--fk-success)', borderColor: 'var(--fk-success)', fontWeight: 700 }}>
              Save Profile
            </Button>
          </Form>
        </div>
      )
    },
    {
      key: 'security',
      label: <Space><Shield size={16}/>Security & 2FA</Space>,
      children: (
        <div style={{ padding: '20px 0' }}>
          <div className="security-card" style={{ padding: 24, borderRadius: 12, border: '1px solid var(--fk-border)', background: 'var(--fk-surface-2)', marginBottom: 24 }}>
            <Row align="middle" gutter={24}>
              <Col span={18}>
                <Title level={5} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Lock size={18} color="var(--fk-success)" />
                  Two-Factor Authentication (2FA)
                </Title>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
                  Protect your account with an extra layer of security. We'll ask for a code from your authenticator app when you log in.
                </Text>
              </Col>
              <Col span={6} style={{ textAlign: 'right' }}>
                {profile?.twoFactorEnabled ? (
                  <Button type="primary" danger onClick={handleDisableMfa} style={{ borderRadius: 8 }}>Disable 2FA</Button>
                ) : (
                  <Button type="primary" onClick={handleSetupMfa} loading={mfaLoading} style={{ borderRadius: 8, background: 'var(--fk-success)', borderColor: 'var(--fk-success)' }}>Setup 2FA</Button>
                )}
              </Col>
            </Row>
          </div>

          <Title level={5}>Password Management</Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13, display: 'block', marginBottom: 16 }}>
            Change your password regularly to keep your account safe.
          </Text>
          <Button icon={<Key size={14}/>} style={{ borderRadius: 8 }}>Change Password</Button>
        </div>
      )
    },
    {
      key: 'sessions',
      label: <Space><Laptop size={16}/>Active Sessions</Space>,
      children: (
        <div style={{ padding: '20px 0' }}>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13, display: 'block', marginBottom: 16 }}>
            These are the devices that are currently logged into your account. You can revoke any session if you see suspicious activity.
          </Text>
          <Table
            dataSource={sessions}
            loading={sessionsLoading}
            pagination={false}
            rowKey="id"
            columns={[
              {
                title: 'Device / IP',
                render: (_, r) => (
                  <Space>
                    <div style={{ padding: 8, background: 'var(--fk-surface-2)', borderRadius: 8 }}>
                      <Laptop size={16} color="#64748b" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.device || 'Unknown Device'}</div>
                      <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{r.ipAddress}</div>
                    </div>
                  </Space>
                )
              },
              {
                title: 'User Agent',
                dataIndex: 'userAgent',
                ellipsis: true,
                render: (ua) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{ua}</Text>
              },
              {
                title: 'Last Activity',
                dataIndex: 'lastActiveAt',
                render: (date) => <Text style={{ fontSize: 12 }}>{formatDate(date)}</Text>
              },
              {
                title: 'Action',
                align: 'right',
                render: (_, r) => (
                  <Button 
                    type="text" 
                    danger 
                    icon={<LogOut size={14}/>} 
                    onClick={() => handleRevokeSession(r.id)}
                  >
                    Revoke
                  </Button>
                )
              }
            ]}
          />
        </div>
      )
    },
    {
      key: 'logs',
      label: <Space><Activity size={16}/>Activity Audit</Space>,
      children: (
        <div style={{ padding: '20px 0' }}>
          <Timeline
            items={logs.map(log => ({
              color: log.action === 'LOGIN' ? 'green' : 'blue',
              children: (
                <div style={{ paddingBottom: 8 }}>
                  <Text strong style={{ fontSize: 13 }}>{log.action}</Text>
                  <div style={{ color: 'var(--fk-text-muted)', fontSize: 12 }}>{log.details}</div>
                  <div style={{ color: '#cbd5e1', fontSize: 11 }}>{formatDate(log.createdAt)} • IP: {log.ipAddress}</div>
                </div>
              )
            }))}
          />
        </div>
      )
    }
  ];

  return (
    <div className="fade-in">
      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>
      ) : (
        <>
          <div style={{ marginBottom: 24 }}>
            <Title level={2} style={{ margin: 0, fontWeight: 800, fontSize: 24, letterSpacing: '-0.02em' }}>Profile Settings</Title>
            <Text style={{ color: 'var(--fk-text-muted)' }}>Manage your account security and preferences.</Text>
          </div>

          <Row gutter={[24, 24]}>
            <Col xs={24} md={6}>
              <div className="fk-card" style={{ padding: '32px 24px', textAlign: 'center' }}>
                <Avatar
                  size={100}
                  src={avatarDataUri(profile?.fullName || 'Admin')}
                  style={{ border: '4px solid var(--fk-success-soft)', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: 16 }}
                />
                <Title level={4} style={{ margin: '0 0 4px', fontWeight: 800 }}>{profile?.fullName}</Title>
                <Tag color="success" style={{ borderRadius: 12, fontWeight: 600 }}>{profile?.role}</Tag>
                
                <Divider style={{ margin: '24px 0' }} />
                
                <Space direction="vertical" size={12} style={{ width: '100%', textAlign: 'left' }}>
                  <InfoRow icon={<Mail size={14}/>} label="Email" value={profile?.email} />
                  <InfoRow icon={<ShieldCheck size={14}/>} label="2FA Status" value={profile?.twoFactorEnabled ? 'Enabled' : 'Disabled'} />
                </Space>
              </div>
            </Col>

            <Col xs={24} md={18}>
              <div className="fk-card" style={{ padding: 24 }}>
                <Tabs defaultActiveKey="info" items={items} />
              </div>
            </Col>
          </Row>

          <Modal
            title={<Space><Shield color="var(--fk-success)" size={20}/>Setup Two-Factor Authentication</Space>}
            open={mfaModalVisible}
            onCancel={() => setMfaModalVisible(false)}
            footer={null}
            width={480}
          >
            <div style={{ textAlign: 'center', padding: '10px 0' }}>
              <div style={{ marginBottom: 24 }}>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
                  Scan the QR code below with your authenticator app (Google Authenticator, Authy, etc.)
                </Text>
              </div>
              
              <div style={{ 
                background: '#fff', 
                padding: 16, 
                borderRadius: 12, 
                display: 'inline-block', 
                border: '1px solid var(--fk-border)',
                marginBottom: 24
              }}>
                {mfaData?.qrUri && <QRCodeSVG value={mfaData.qrUri} size={200} level="H" />}
              </div>

              <div style={{ marginBottom: 24, textAlign: 'left' }}>
                <Text strong style={{ fontSize: 12, color: 'var(--fk-text-muted)', display: 'block', marginBottom: 8 }}>CAN'T SCAN? USE THIS KEY:</Text>
                <div style={{ 
                  padding: '12px', 
                  background: 'var(--fk-surface-2)', 
                  borderRadius: 8, 
                  fontFamily: 'monospace', 
                  fontSize: 16, 
                  textAlign: 'center',
                  letterSpacing: 2,
                  border: '1px dashed #cbd5e1'
                }}>
                  {mfaData?.secret}
                </div>
              </div>

              <Divider style={{ margin: '24px 0' }} />

              <div style={{ textAlign: 'left' }}>
                <Text strong style={{ display: 'block', marginBottom: 8 }}>Enter the 6-digit code:</Text>
                <Input 
                  size="large" 
                  placeholder="000 000" 
                  maxLength={6} 
                  value={mfaCode}
                  onChange={e => setMfaCode(e.target.value.replace(/\D/g, ''))}
                  style={{ textAlign: 'center', fontSize: 24, letterSpacing: 8, height: 60, borderRadius: 12 }}
                />
                <Button 
                  type="primary" 
                  block 
                  size="large" 
                  onClick={handleVerifyMfa}
                  loading={mfaLoading}
                  style={{ marginTop: 16, borderRadius: 12, height: 50, background: 'var(--fk-success)', fontWeight: 700 }}
                >
                  Verify & Activate
                </Button>
              </div>
            </div>
          </Modal>
        </>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <div style={{ color: 'var(--fk-text-muted)', marginTop: 2 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>{label}</div>
        <div style={{ fontWeight: 600, fontSize: 13 }}>{value}</div>
      </div>
    </div>
  );
}
