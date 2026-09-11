import React, { useEffect, useState } from 'react';
import {
  Typography, Space, Row, Col, Avatar, Tag, Divider,
  Form, Input, Button, Select, App, Spin, Tabs, Table, Popconfirm, Modal
} from 'antd';
import {
  User, Mail, ShieldCheck, Smartphone,
  ShieldAlert, Monitor, LogOut, CheckCircle, Info
} from 'lucide-react';
import {
  getProfile, updateProfile, getSessions, revokeSession,
  setupMfa, verifyMfa, disableMfa
} from '../api';
import { QRCodeSVG } from 'qrcode.react';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import MfaCodeModal from '@fastkesh/shared/MfaCodeModal.jsx';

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
  const [disableMfaOpen, setDisableMfaOpen] = useState(false);

  // Security state
  const [sessions, setSessions] = useState([]);
  const [sessLoading, setSessLoading] = useState(false);
  const [mfaModal, setMfaModal] = useState(false);
  const [mfaData, setMfaData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const { message: msg } = App.useApp();

  const loadProfile = () => {
    getProfile()
      .then((data) => setProfile(data))
      .catch(() => {
        const saved = localStorage.getItem('fk_merchant_user');
        if (saved) setProfile(JSON.parse(saved));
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
      msg.success('Profile updated.');
    } catch (err) {
      msg.error("Couldn't update your profile");
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (id) => {
    try {
      await revokeSession(id);
      msg.success('Session revoked');
      loadSessions();
    } catch (err) {
      msg.error("Couldn't revoke that session");
    }
  };

  const handleMfaSetup = async () => {
    try {
      const data = await setupMfa();
      setMfaData(data);
      setMfaModal(true);
    } catch (err) {
      msg.error("Couldn't start two-factor setup");
    }
  };

  const handleMfaVerify = async () => {
    if (!mfaCode) return;
    setVerifying(true);
    try {
      await verifyMfa(mfaCode);
      msg.success('Two-factor is on.');
      setMfaModal(false);
      setMfaCode('');
      loadProfile();
    } catch (err) {
      msg.error('Invalid verification code');
    } finally {
      setVerifying(false);
    }
  };

  const handleDisableMfa = () => setDisableMfaOpen(true);

  const sessionColumns = [
    {
      title: 'Device / IP',
      dataIndex: 'device',
      render: (device, record) => (
        <Space size={12}>
          <div style={{ padding: 10, background: 'var(--fk-surface-2)', borderRadius: 8 }}>
            <Monitor size={16} color="var(--fk-text-muted)" />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--fk-text-primary)' }}>{device || 'Unknown device'}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontFamily: 'var(--fk-font-mono)' }}>{record.ipAddress}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Last active',
      dataIndex: 'lastActiveAt',
      render: (val) => <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{formatDate(val)}</span>
    },
    {
      title: 'Status',
      dataIndex: 'id',
      render: () => <Tag color="success">Active</Tag>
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
            <Title level={4} style={{ margin: 0, fontWeight: 600 }}>Account details</Title>
            <Text type="secondary">Your name, contact details and regional preferences</Text>
          </div>
          <Form form={form} layout="vertical" onFinish={handleSave} requiredMark={false}>
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item label="Full name" name="fullName" rules={[{ required: true }]}>
                  <Input prefix={<User size={14} color="var(--fk-text-muted)" />} size="large" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Email">
                  <Input value={profile?.email} disabled size="large" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Phone" name="phone">
                  <Input prefix={<Smartphone size={14} color="var(--fk-text-muted)" />} size="large" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Timezone" name="timezone">
                  <Select options={TIMEZONES.map(tz => ({ value: tz, label: tz }))} size="large" showSearch />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Language" name="language">
                  <Select options={LANGUAGES} size="large" />
                </Form.Item>
              </Col>
            </Row>
            <Button type="primary" htmlType="submit" loading={saving} size="large" style={{ height: 44, paddingInline: 32, borderRadius: 8 }}>
              Save changes
            </Button>
          </Form>
        </div>
      )
    },
    {
      key: 'security',
      label: <Space><ShieldAlert size={14} /> Security</Space>,
      children: (
        <div style={{ padding: '24px' }}>
          <Row gutter={40}>
            <Col xs={24} lg={12}>
              <div style={{ marginBottom: 32 }}>
                <Title level={4} style={{ margin: 0, fontWeight: 600 }}>Two-factor authentication</Title>
                <Text type="secondary">Add an authenticator app for an extra layer of security.</Text>
              </div>

              {profile?.twoFactorEnabled ? (
                <div style={{ padding: 24, background: 'var(--fk-success-soft)', borderRadius: 12, border: '1px solid var(--fk-success-soft)', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ background: 'var(--fk-success)', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ShieldCheck size={20} color="var(--fk-on-primary)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'var(--fk-success)' }}>Two-factor is on</div>
                    <div style={{ fontSize: 12, color: 'var(--fk-text-secondary)' }}>Your account is protected with an authenticator app.</div>
                  </div>
                  <Button danger type="text" onClick={handleDisableMfa}>Turn off</Button>
                </div>
              ) : (
                <div style={{ padding: 24, background: 'var(--fk-warning-soft)', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ background: 'var(--fk-warning)', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ShieldAlert size={20} color="var(--fk-on-primary)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'var(--fk-warning)' }}>Two-factor is off</div>
                    <div style={{ fontSize: 12, color: 'var(--fk-text-secondary)' }}>Turn it on to require a code at sign-in.</div>
                  </div>
                  <Button type="primary" onClick={handleMfaSetup} style={{ borderRadius: 8 }}>Turn on</Button>
                </div>
              )}

              <div style={{ marginTop: 32 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--fk-text-primary)', marginBottom: 16 }}>Active sessions</div>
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
            <Col xs={24} lg={12}>
              <div style={{ padding: 24, background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border)' }}>
                <Title level={5} style={{ marginBottom: 20, fontWeight: 600 }}>Tips</Title>
                <Space direction="vertical" size={16}>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <CheckCircle size={14} color="var(--fk-success)" style={{ flexShrink: 0, marginTop: 3 }} />
                    <Text style={{ fontSize: 13 }}>Use a unique password for FastKesh</Text>
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <CheckCircle size={14} color="var(--fk-success)" style={{ flexShrink: 0, marginTop: 3 }} />
                    <Text style={{ fontSize: 13 }}>Turn on two-factor on your email account too</Text>
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <CheckCircle size={14} color="var(--fk-success)" style={{ flexShrink: 0, marginTop: 3 }} />
                    <Text style={{ fontSize: 13 }}>Review your active sessions regularly</Text>
                  </div>
                </Space>
                <Divider />
                <div style={{ display: 'flex', gap: 12 }}>
                  <Info size={16} color="var(--fk-info)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <Text type="secondary" style={{ fontSize: 12 }}>Lost your authenticator device? Contact support to recover access.</Text>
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
          <h1 className="fk-page-title" style={{ marginBottom: 16 }}>Profile</h1>
          <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '32px 32px 0', borderBottom: '1px solid var(--fk-border-light)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 24 }}>
                <Avatar size={80} src={avatarDataUri(profile?.fullName)} style={{ border: '4px solid var(--fk-surface)', boxShadow: 'var(--fk-shadow-md)' }} />
                <div>
                  <Title level={3} style={{ margin: 0, fontWeight: 600 }}>{profile?.fullName}</Title>
                  <Text type="secondary" style={{ fontWeight: 500 }}>{profile?.role} • Account #{profile?.id?.slice(0, 8)}</Text>
                </div>
              </div>
              <Tabs defaultActiveKey="profile" items={items} />
            </div>
          </div>
        </div>
      )}

      <MfaCodeModal
        open={disableMfaOpen}
        title="Turn off two-factor?"
        description="This makes your account less secure. Enter a current code from your authenticator app to confirm."
        okText="Turn off"
        danger
        onCancel={() => setDisableMfaOpen(false)}
        onConfirm={async (code) => {
          await disableMfa(code);
          setDisableMfaOpen(false);
          msg.success('Two-factor turned off');
          loadProfile();
        }}
      />

      {/* MFA modal */}
      <Modal
        title="Set up two-factor"
        open={mfaModal}
        onCancel={() => setMfaModal(false)}
        footer={null}
        width={400}
        centered
        styles={{ body: { padding: 32, textAlign: 'center' } }}
      >
        <div style={{ marginBottom: 24 }}>
          <Text style={{ fontWeight: 600, color: 'var(--fk-text-muted)' }}>Scan this QR code with your authenticator app</Text>
        </div>
        <div style={{ display: 'inline-block', padding: 16, background: '#ffffff', borderRadius: 12, border: '1px solid var(--fk-border)', marginBottom: 24 }}>
          {mfaData && <QRCodeSVG value={mfaData.qrUri} size={200} />}
        </div>
        <div style={{ textAlign: 'left', marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 8 }}>Enter the 6-digit code</div>
          <Input
            size="large"
            placeholder="000000"
            maxLength={6}
            value={mfaCode}
            onChange={e => setMfaCode(e.target.value)}
            style={{ height: 52, fontSize: 22, textAlign: 'center', fontWeight: 700, letterSpacing: 8, borderRadius: 8 }}
          />
        </div>
        <Button
          type="primary"
          block
          size="large"
          loading={verifying}
          onClick={handleMfaVerify}
          style={{ height: 48, borderRadius: 8, fontWeight: 600 }}
        >
          Turn on two-factor
        </Button>
      </Modal>
    </div>
  );
}
