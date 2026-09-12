import React, { useCallback, useEffect, useState } from 'react';
import useAsyncData, { useAsyncList } from '@fastkesh/shared/useAsyncData.js';
import {
  Typography, Space, Row, Col, Avatar, Tag, Divider,
  Form, Input, Button, Select, App, Spin, Timeline, Tabs, Table, Modal
} from 'antd';
import {
  User, Mail, ShieldCheck, Smartphone,
  Activity, Shield, Lock, Laptop, LogOut, Key
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  getProfile, updateProfile, getAdminLogs,
  getActiveSessions, revokeSession, setupMfa, verifyMfa, disableMfa
} from '../api';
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
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  // MFA state
  const [mfaModalVisible, setMfaModalVisible] = useState(false);
  const [mfaData, setMfaData] = useState(null);
  const [mfaLoading, setMfaLoading] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [disableMfaOpen, setDisableMfaOpen] = useState(false);

  // The profile card and its activity feed load together; sessions are their own
  // read so revoking one can refresh just that list.
  const fetchProfile = useCallback(async () => {
    const [data, logsData] = await Promise.all([
      getProfile(),
      getAdminLogs({ size: 50 }).catch(() => ({ items: [] })),
    ]);
    return { ...data, activity: logsData?.items ?? [] };
  }, []);
  const onProfileError = useCallback(() => message.error("Couldn't load your profile"), [message]);
  const onSessionsError = useCallback(() => message.error("Couldn't load active sessions"), [message]);

  const { data: profile, loading, reload: loadProfile, setData: setProfile } =
    useAsyncData(fetchProfile, { onError: onProfileError });
  const { data: sessions, loading: sessionsLoading, reload: loadSessions } =
    useAsyncList(getActiveSessions, { onError: onSessionsError });
  const logs = profile?.activity ?? [];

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
      setProfile(prev => ({ ...prev, ...updated }));  // patched in place, no refetch
      message.success('Profile updated.');
    } catch {
      message.error("Couldn't update your profile");
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await revokeSession(id);
      message.success('Session revoked');
      loadSessions();
    } catch {
      message.error("Couldn't revoke that session");
    }
  };

  const handleSetupMfa = async () => {
    setMfaLoading(true);
    try {
      const data = await setupMfa();
      setMfaData(data);
      setMfaModalVisible(true);
    } catch {
      message.error("Couldn't start two-factor setup");
    } finally {
      setMfaLoading(false);
    }
  };

  const handleVerifyMfa = async () => {
    if (!mfaCode) return;
    setMfaLoading(true);
    try {
      await verifyMfa(mfaCode);
      message.success('Two-factor is on.');
      setMfaModalVisible(false);
      setMfaCode('');
      loadProfile();
    } catch {
      message.error("That code didn't match. Try again.");
    } finally {
      setMfaLoading(false);
    }
  };

  const handleDisableMfa = () => setDisableMfaOpen(true);

  const items = [
    {
      key: 'info',
      label: <Space><User size={16}/>Basic info</Space>,
      children: (
        <div style={{ padding: '20px 0' }}>
          <Form form={form} layout="vertical" onFinish={handleSave} requiredMark={false}>
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item label="Full name" name="fullName" rules={[{ required: true }]}>
                  <Input prefix={<User size={15} color="var(--fk-text-muted)" />} size="large" className="fk-input-modern" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Email">
                  <Input prefix={<Mail size={15} color="var(--fk-text-muted)" />} value={profile?.email} disabled size="large" className="fk-input-modern" style={{ background: 'var(--fk-surface-2)' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Phone" name="phone">
                  <Input prefix={<Smartphone size={15} color="var(--fk-text-muted)" />} size="large" className="fk-input-modern" />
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
            <Button type="primary" htmlType="submit" loading={saving} size="large" style={{ marginTop: 20, borderRadius: 8, fontWeight: 600 }}>
              Save changes
            </Button>
          </Form>
        </div>
      )
    },
    {
      key: 'security',
      label: <Space><Shield size={16}/>Security</Space>,
      children: (
        <div style={{ padding: '20px 0' }}>
          <div className="security-card" style={{ padding: 24, borderRadius: 12, border: '1px solid var(--fk-border)', background: 'var(--fk-surface-2)', marginBottom: 24 }}>
            <Row align="middle" gutter={24}>
              <Col span={18}>
                <Title level={5} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                  <Lock size={18} color="var(--fk-success)" />
                  Two-factor authentication
                </Title>
                <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
                  We'll ask for a code from your authenticator app when you sign in.
                </Text>
              </Col>
              <Col span={6} style={{ textAlign: 'right' }}>
                {profile?.twoFactorEnabled ? (
                  <Button type="primary" danger onClick={handleDisableMfa} style={{ borderRadius: 8 }}>Turn off</Button>
                ) : (
                  <Button type="primary" onClick={handleSetupMfa} loading={mfaLoading} style={{ borderRadius: 8 }}>Set up</Button>
                )}
              </Col>
            </Row>
          </div>

          <Title level={5} style={{ fontWeight: 600 }}>Password</Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13, display: 'block', marginBottom: 16 }}>
            Change your password regularly to keep your account safe.
          </Text>
          <Button icon={<Key size={14}/>} style={{ borderRadius: 8 }}>Change password</Button>
        </div>
      )
    },
    {
      key: 'sessions',
      label: <Space><Laptop size={16}/>Sessions</Space>,
      children: (
        <div style={{ padding: '20px 0' }}>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13, display: 'block', marginBottom: 16 }}>
            The devices currently signed in to your account. Revoke any session that looks unfamiliar.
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
                      <Laptop size={16} color="var(--fk-text-muted)" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.device || 'Unknown device'}</div>
                      <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{r.ipAddress}</div>
                    </div>
                  </Space>
                )
              },
              {
                title: 'User agent',
                dataIndex: 'userAgent',
                ellipsis: true,
                render: (ua) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{ua}</Text>
              },
              {
                title: 'Last active',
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
      label: <Space><Activity size={16}/>Activity</Space>,
      children: (
        <div style={{ padding: '20px 0' }}>
          <Timeline
            items={logs.map(log => ({
              color: log.action === 'LOGIN' ? 'green' : 'blue',
              children: (
                <div style={{ paddingBottom: 8 }}>
                  <Text strong style={{ fontSize: 13 }}>{log.action}</Text>
                  <div style={{ color: 'var(--fk-text-muted)', fontSize: 12 }}>{log.details}</div>
                  <div style={{ color: 'var(--fk-text-muted)', fontSize: 11 }}>{formatDate(log.timestamp)} • IP: {log.ipAddress}</div>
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
            <h1 className="fk-page-title" style={{ margin: 0 }}>Profile</h1>
            <Text style={{ color: 'var(--fk-text-muted)' }}>Manage your account security and preferences.</Text>
          </div>

          <Row gutter={[24, 24]}>
            <Col xs={24} md={6}>
              <div className="fk-card" style={{ padding: '32px 24px', textAlign: 'center' }}>
                <Avatar
                  size={100}
                  src={avatarDataUri(profile?.fullName || 'Admin')}
                  style={{ border: '4px solid var(--fk-surface)', boxShadow: 'var(--fk-shadow-sm)', marginBottom: 16 }}
                />
                <Title level={4} style={{ margin: '0 0 4px', fontWeight: 600 }}>{profile?.fullName}</Title>
                <Tag color="success" style={{ borderRadius: 12, fontWeight: 600 }}>{profile?.role}</Tag>

                <Divider style={{ margin: '24px 0' }} />

                <Space direction="vertical" size={12} style={{ width: '100%', textAlign: 'left' }}>
                  <InfoRow icon={<Mail size={14}/>} label="Email" value={profile?.email} />
                  <InfoRow icon={<ShieldCheck size={14}/>} label="Two-factor" value={profile?.twoFactorEnabled ? 'On' : 'Off'} />
                </Space>
              </div>
            </Col>

            <Col xs={24} md={18}>
              <div className="fk-card" style={{ padding: 24 }}>
                <Tabs defaultActiveKey="info" items={items} />
              </div>
            </Col>
          </Row>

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
              message.success('Two-factor turned off');
              loadProfile();
            }}
          />

          <Modal
            title={<Space><Shield color="var(--fk-success)" size={20}/>Set up two-factor</Space>}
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
                background: '#ffffff',
                padding: 16,
                borderRadius: 12,
                display: 'inline-block',
                border: '1px solid var(--fk-border)',
                marginBottom: 24
              }}>
                {mfaData?.qrUri && <QRCodeSVG value={mfaData.qrUri} size={200} level="H" />}
              </div>

              <div style={{ marginBottom: 24, textAlign: 'left' }}>
                <Text strong style={{ fontSize: 12, color: 'var(--fk-text-muted)', display: 'block', marginBottom: 8 }}>Can't scan? Use this key:</Text>
                <div style={{
                  padding: '12px',
                  background: 'var(--fk-surface-2)',
                  borderRadius: 8,
                  fontFamily: 'var(--fk-font-mono)',
                  fontSize: 16,
                  textAlign: 'center',
                  letterSpacing: 2,
                  border: '1px dashed var(--fk-border)'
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
                  style={{ textAlign: 'center', fontSize: 24, letterSpacing: 8, height: 60, borderRadius: 8 }}
                />
                <Button
                  type="primary"
                  block
                  size="large"
                  onClick={handleVerifyMfa}
                  loading={mfaLoading}
                  style={{ marginTop: 16, borderRadius: 8, height: 48, fontWeight: 600 }}
                >
                  Turn on two-factor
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
