import React, { useEffect, useState } from 'react';
import {
  Typography, Space, Row, Col, Avatar, Tag, Divider,
  Form, Input, Button, Select, App, Spin, Tooltip, Tabs, Table, Popconfirm, Modal, Alert
} from 'antd';
import { 
  User, Mail, ShieldCheck, Smartphone, Globe, Clock, Calendar, 
  Edit3, ShieldAlert, Monitor, LogOut, Lock, CheckCircle, Info
} from 'lucide-react';
import { 
  getProfile, updateProfile, getSessions, revokeSession, 
  setupMfa, verifyMfa, disableMfa 
} from '../api';
import { QRCodeSVG } from 'qrcode.react';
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
  const [form] = Form.useForm();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Security State
  const [sessions, setSessions] = useState([]);
  const [sessLoading, setSessLoading] = useState(false);
  const [mfaModal, setMfaModal] = useState(false);
  const [mfaData, setMfaData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const { message: msg } = App.useApp();

  const loadProfile = () => {
    getProfile()
      .then((data) => {
        setProfile(data);
      })
      .catch(() => {
        const saved = localStorage.getItem('fk_merchant_user');
        if (saved) {
          const data = JSON.parse(saved);
          setProfile(data);
          form.setFieldsValue({ fullName: data.fullName, email: data.email });
        }
      })
      .finally(() => setLoading(false));
  };

  const loadSessions = async () => {
    setSessLoading(true);
    try {
      const data = await getSessions();
      setSessions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setSessLoading(false);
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
      const saved = localStorage.getItem('fk_merchant_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        localStorage.setItem('fk_merchant_user', JSON.stringify({ ...parsed, fullName: updated.fullName }));
      }
      msg.success('Executive profile updated');
    } catch (err) {
      msg.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (id) => {
    try {
      await revokeSession(id);
      msg.success('Session revoked successfully');
      loadSessions();
    } catch (err) {
      msg.error('Failed to revoke session');
    }
  };

  const handleMfaSetup = async () => {
    try {
      const data = await setupMfa();
      setMfaData(data);
      setMfaModal(true);
    } catch (err) {
      msg.error('Failed to initialize MFA setup');
    }
  };

  const handleMfaVerify = async () => {
    if (!mfaCode) return;
    setVerifying(true);
    try {
      await verifyMfa(mfaCode);
      msg.success('MFA enabled successfully');
      setMfaModal(false);
      setMfaCode('');
      loadProfile();
    } catch (err) {
      msg.error('Invalid verification code');
    } finally {
      setVerifying(false);
    }
  };

  const handleDisableMfa = async () => {
    try {
      await disableMfa();
      msg.success('MFA disabled');
      loadProfile();
    } catch (err) {
      msg.error('Failed to disable MFA');
    }
  };

  const sessionColumns = [
    {
      title: 'Device / IP',
      dataIndex: 'device',
      render: (device, record) => (
        <Space size={12}>
          <div style={{ padding: 10, background: 'var(--fk-surface-2)', borderRadius: 8 }}>
            <Monitor size={16} color="#64748b" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--fk-text-primary)' }}>{device || 'Unknown Device'}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontFamily: 'monospace' }}>{record.ipAddress}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Last Active',
      dataIndex: 'lastActiveAt',
      render: (val) => <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{formatDate(val)}</span>
    },
    {
      title: 'Status',
      dataIndex: 'id',
      render: (id) => <Tag color="success">ACTIVE</Tag>
    },
    {
      title: 'Actions',
      dataIndex: 'id',
      align: 'right',
      render: (id) => (
        <Popconfirm title="Revoke this session?" onConfirm={() => handleRevoke(id)}>
          <Button type="text" danger icon={<LogOut size={14} />} size="small">Revoke</Button>
        </Popconfirm>
      )
    }
  ];

  const items = [
    {
      key: 'profile',
      label: <Space><User size={14} /> Profile</Space>,
      children: (
        <div style={{ padding: '24px' }}>
          <div style={{ marginBottom: 32 }}>
            <Title level={4} style={{ margin: 0, fontWeight: 800 }}>Account Details</Title>
            <Text type="secondary">Manage your legal identity and regional preferences</Text>
          </div>
          <Form form={form} layout="vertical" onFinish={handleSave} requiredMark={false}>
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item label="Full Legal Name" name="fullName" rules={[{ required: true }]}>
                  <Input prefix={<User size={14} />} size="large" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Email Address">
                  <Input value={profile?.email} disabled size="large" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Contact Phone" name="phone">
                  <Input prefix={<Smartphone size={14} />} size="large" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Timezone" name="timezone">
                  <Select options={TIMEZONES.map(tz => ({ value: tz, label: tz }))} size="large" />
                </Form.Item>
              </Col>
            </Row>
            <Button type="primary" htmlType="submit" loading={saving} size="large" style={{ height: 48, paddingInline: 40, borderRadius: 10, fontWeight: 700 }}>
              Save Changes
            </Button>
          </Form>
        </div>
      )
    },
    {
      key: 'security',
      label: <Space><ShieldAlert size={14} /> Security Hub</Space>,
      children: (
        <div style={{ padding: '24px' }}>
          <Row gutter={40}>
            <Col span={12}>
              <div style={{ marginBottom: 32 }}>
                <Title level={4} style={{ margin: 0, fontWeight: 800 }}>Multi-Factor Authentication</Title>
                <Text type="secondary">Add an extra layer of security to your executive account</Text>
              </div>

              {profile?.twoFactorEnabled ? (
                <div style={{ padding: 24, background: 'var(--fk-success-soft)', borderRadius: 16, border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ background: 'var(--fk-success)', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ShieldCheck size={20} color="#fff" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, color: '#166534' }}>MFA is Active</div>
                    <div style={{ fontSize: 12, color: '#15803d' }}>Your account is protected by hardware-level TOTP</div>
                  </div>
                  <Button danger type="text" onClick={handleDisableMfa} style={{ fontWeight: 700 }}>Disable</Button>
                </div>
              ) : (
                <div style={{ padding: 24, background: '#fffbeb', borderRadius: 16, border: '1px solid var(--fk-warning-soft)', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ background: 'var(--fk-warning)', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ShieldAlert size={20} color="#fff" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, color: '#92400e' }}>MFA is Disabled</div>
                    <div style={{ fontSize: 12, color: '#b45309' }}>Your account is currently vulnerable to password leaks</div>
                  </div>
                  <Button type="primary" onClick={handleMfaSetup} style={{ background: '#92400e', border: 'none', borderRadius: 8, fontWeight: 700 }}>Enable MFA</Button>
                </div>
              )}

              <div style={{ marginTop: 32 }}>
                <div style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>Active Terminal Sessions</div>
                <Table
                  rowKey="id"
                  dataSource={sessions}
                  columns={sessionColumns}
                  loading={sessLoading}
                  pagination={false}
                  size="small"
                />
              </div>
            </Col>
            <Col span={12}>
              <div style={{ padding: 32, background: 'var(--fk-surface-2)', borderRadius: 20, border: '1px solid var(--fk-border)' }}>
                <Title level={5} style={{ marginBottom: 20 }}>Security Best Practices</Title>
                <Space direction="vertical" size={16}>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <CheckCircle size={14} color="var(--fk-success)" />
                    <Text size="small">Use a unique password for FastKesh</Text>
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <CheckCircle size={14} color="var(--fk-success)" />
                    <Text size="small">Enable 2FA on your master email account</Text>
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <CheckCircle size={14} color="var(--fk-success)" />
                    <Text size="small">Regularly audit your active sessions</Text>
                  </div>
                </Space>
                <Divider />
                <div style={{ display: 'flex', gap: 12 }}>
                  <Info size={16} color="var(--fk-info)" />
                  <Text type="secondary" style={{ fontSize: 12 }}>If you lose your MFA device, please contact FastKesh High-Value Support immediately.</Text>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      )
    }
  ];

  return (
    <div className="fade-in">
      {loading ? (
        <div style={{ textAlign: 'center', padding: '100px 0' }}><Spin size="large" /></div>
      ) : (
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Row gutter={24}>
            <Col span={24}>
              <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '32px 32px 0', borderBottom: '1px solid var(--fk-border-light)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 24 }}>
                    <Avatar size={80} src={avatarDataUri(profile?.fullName)} style={{ border: '4px solid #fff', boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }} />
                    <div>
                      <Title level={3} style={{ margin: 0, fontWeight: 900 }}>{profile?.fullName}</Title>
                      <Text type="secondary" style={{ fontWeight: 600 }}>{profile?.role} • Account #{profile?.id?.slice(0,8)}</Text>
                    </div>
                  </div>
                  <Tabs defaultActiveKey="profile" items={items} />
                </div>
              </div>
            </Col>
          </Row>
        </div>
      )}

      {/* MFA Modal */}
      <Modal
        title="Secure Identity Verification"
        open={mfaModal}
        onCancel={() => setMfaModal(false)}
        footer={null}
        width={400}
        centered
        styles={{ body: { padding: 32, textAlign: 'center' } }}
      >
        <div style={{ marginBottom: 24 }}>
          <Text style={{ fontWeight: 600, color: 'var(--fk-text-muted)' }}>Scan this code with Google Authenticator or Authy</Text>
        </div>
        <div style={{ display: 'inline-block', padding: 16, background: '#fff', borderRadius: 16, border: '1px solid var(--fk-border)', marginBottom: 24 }}>
          {mfaData && <QRCodeSVG value={mfaData.qrUri} size={200} />}
        </div>
        <div style={{ textAlign: 'left', marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-muted)', marginBottom: 8 }}>ENTER 6-DIGIT CODE</div>
          <Input 
            size="large" 
            placeholder="000000" 
            maxLength={6} 
            value={mfaCode}
            onChange={e => setMfaCode(e.target.value)}
            style={{ height: 56, fontSize: 24, textAlign: 'center', fontWeight: 900, letterSpacing: 8, borderRadius: 12 }}
          />
        </div>
        <Button 
          type="primary" 
          block 
          size="large" 
          loading={verifying}
          onClick={handleMfaVerify}
          style={{ height: 52, borderRadius: 12, fontWeight: 700, background: '#0f172a', border: 'none' }}
        >
          Verify & Enable
        </Button>
      </Modal>
    </div>
  );
}
