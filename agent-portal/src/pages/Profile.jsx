import React, { useEffect, useState } from 'react';
import {
  Typography, Space, Row, Col, Avatar, Tag, Divider,
  Form, Input, Button, Select, message, Spin, Tooltip
} from 'antd';
import { User, Mail, ShieldCheck, Smartphone, Globe, Clock, Calendar, Edit3 } from 'lucide-react';
import { getProfile, updateProfile } from '../api';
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

  const loadProfile = () => {
    getProfile()
      .then((data) => {
        setProfile(data);
        setProfile(data);
        form.setFieldsValue({
          fullName: data.fullName,
          email:    data.email,
          phone:    data.phone,
          timezone: data.timezone || 'UTC',
          language: data.language || 'en',
        });
      })
      .catch(() => {
        // Fallback to localStorage
        const saved = localStorage.getItem('fk_admin_user');
        if (saved) {
          const data = JSON.parse(saved);
          setProfile(data);
          form.setFieldsValue({ fullName: data.fullName, email: data.email });
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadProfile(); }, []);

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
      // Update localStorage cache
      const saved = localStorage.getItem('fk_admin_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        localStorage.setItem('fk_admin_user', JSON.stringify({ ...parsed, fullName: updated.fullName }));
      }
      message.success('Profile updated successfully!');
    } catch (err) {
      message.error('Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }} className="fade-in">
      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
          <div style={{ marginTop: 16, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Syncing Account Identity...</div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div style={{ marginBottom: 4 }}>
            <h2 className="fk-page-title" style={{ margin: 0 }}>Account Identity</h2>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Global agent profile and regional preferences management</div>
          </div>

          <Row gutter={[24, 24]}>
            {/* Left: ID Card */}
            <Col xs={24} md={8}>
              <div className="fk-card" style={{ padding: '40px 24px', textAlign: 'center', height: '100%' }}>
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: 24 }}>
                  <Avatar
                    size={120}
                    src={avatarDataUri(profile?.fullName || 'Agent')}
                    style={{ border: '4px solid #fff', boxShadow: '0 8px 30px rgba(0,0,0,0.08)' }}
                  />
                  <div style={{
                    position: 'absolute', bottom: 4, right: 4,
                    width: 32, height: 32, borderRadius: '50%',
                    background: 'var(--fk-primary)', border: '3px solid #fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                  }}>
                    <ShieldCheck size={14} color="#fff" />
                  </div>
                </div>

                <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-text-main)', margin: '0 0 4px' }}>
                  {profile?.fullName || 'Agent User'}
                </h3>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-sub)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 20 }}>
                  {profile?.role?.replace('_', ' ') || 'Global Agent Node'}
                </div>

                <Tag color="success" style={{ borderRadius: 20, padding: '4px 16px', border: 'none', background: 'var(--fk-primary-bg)', color: 'var(--fk-primary)', fontWeight: 800, fontSize: 10 }}>
                  TERMINAL ACTIVE
                </Tag>

                <div style={{ margin: '32px 0', height: '1px', background: 'linear-gradient(to right, transparent, var(--fk-border), transparent)' }}></div>

                <Space direction="vertical" size={16} style={{ width: '100%', textAlign: 'left' }}>
                  <InfoRow icon={<Mail size={16} />} label="Network Email" value={profile?.email} />
                  <InfoRow icon={<Smartphone size={16} />} label="Encrypted Phone" value={profile?.phone || '—'} />
                  <InfoRow icon={<Globe size={16} />} label="Operating Zone" value={profile?.timezone || 'UTC'} />
                  <InfoRow icon={<Calendar size={16} />} label="Onboarded" value={formatDate(profile?.createdAt)} />
                </Space>
              </div>
            </Col>

            {/* Right: Edit Form */}
            <Col xs={24} md={16}>
              <div className="fk-card" style={{ padding: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
                   <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--fk-bg)', border: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Edit3 size={18} color="var(--fk-primary)" />
                   </div>
                   <div>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: 'var(--fk-text-main)' }}>Personal Information</h4>
                      <div style={{ fontSize: 12, color: 'var(--fk-text-sub)', fontWeight: 500 }}>Update your display identity and regional localization</div>
                   </div>
                </div>

                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleSave}
                  requiredMark={false}
                >
                  <Row gutter={24}>
                    <Col span={12}>
                      <Form.Item
                        label={<span style={{ fontWeight: 700, fontSize: 11, color: 'var(--fk-text-sub)' }}>FULL NAME</span>}
                        name="fullName"
                        rules={[{ required: true, message: 'Required' }]}
                      >
                        <Input
                          prefix={<User size={16} color="var(--fk-border)" />}
                          placeholder="Enter legal name"
                          size="large"
                          style={{ height: 44, borderRadius: 10 }}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        label={<span style={{ fontWeight: 700, fontSize: 11, color: 'var(--fk-text-sub)' }}>EMAIL ADDRESS (READ-ONLY)</span>}
                        name="email"
                      >
                        <Input
                          prefix={<Mail size={16} color="var(--fk-border)" />}
                          disabled
                          size="large"
                          style={{ height: 44, borderRadius: 10, background: 'var(--fk-bg)' }}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={24}>
                    <Col span={12}>
                      <Form.Item
                        label={<span style={{ fontWeight: 700, fontSize: 11, color: 'var(--fk-text-sub)' }}>PHONE NUMBER</span>}
                        name="phone"
                      >
                        <Input
                          prefix={<Smartphone size={16} color="var(--fk-border)" />}
                          placeholder="+971 50 000 0000"
                          size="large"
                          style={{ height: 44, borderRadius: 10 }}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        label={<span style={{ fontWeight: 700, fontSize: 11, color: 'var(--fk-text-sub)' }}>SYSTEM ROLE</span>}
                      >
                        <Input
                          prefix={<ShieldCheck size={16} color="var(--fk-border)" />}
                          value={profile?.role?.replace('_', ' ') || 'AGENT'}
                          disabled
                          size="large"
                          style={{ height: 44, borderRadius: 10, background: 'var(--fk-bg)' }}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={24}>
                    <Col span={12}>
                      <Form.Item
                        label={<span style={{ fontWeight: 700, fontSize: 11, color: 'var(--fk-text-sub)' }}>TIMEZONE</span>}
                        name="timezone"
                      >
                        <Select
                          size="large"
                          style={{ height: 44 }}
                          options={TIMEZONES.map(tz => ({ value: tz, label: tz }))}
                          showSearch
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        label={<span style={{ fontWeight: 700, fontSize: 11, color: 'var(--fk-text-sub)' }}>SYSTEM LANGUAGE</span>}
                        name="language"
                      >
                        <Select
                          size="large"
                          style={{ height: 44 }}
                          options={LANGUAGES}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={saving}
                      size="large"
                      style={{
                        background: 'var(--fk-text-main)', border: 'none',
                        borderRadius: 10, fontWeight: 700, paddingInline: 32,
                        height: 44, fontSize: 14
                      }}
                    >
                      Save Profile Identity
                    </Button>
                    <Button
                      size="large"
                      onClick={() => loadProfile()}
                      style={{ borderRadius: 10, fontWeight: 600, height: 44, color: 'var(--fk-text-sub)' }}
                    >
                      Reset
                    </Button>
                  </div>
                </Form>
              </div>
            </Col>
          </Row>
        </>
      )}
    </Space>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--fk-bg)', border: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {React.cloneElement(icon, { size: 14, color: 'var(--fk-primary)' })}
      </div>
      <div>
        <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-main)' }}>{value}</div>
      </div>
    </div>
  );
}
