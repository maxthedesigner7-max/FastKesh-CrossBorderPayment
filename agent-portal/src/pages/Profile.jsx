import React, { useCallback, useEffect, useState } from 'react';
import useAsyncData from '@fastkesh/shared/useAsyncData.js';
import {
  Space, Row, Col, Avatar, Tag,
  Form, Input, Button, Select, message, Spin
} from 'antd';
import { User, Mail, ShieldCheck, Smartphone, Globe, Calendar, Edit3 } from 'lucide-react';
import { getProfile, updateProfile } from '../api';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';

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
  const [saving, setSaving] = useState(false);

  // Falls back to the cached profile so the page still shows a name offline.
  const fetchProfile = useCallback(async () => {
    try {
      return await getProfile();
    } catch (e) {
      const saved = localStorage.getItem('fk_admin_user');
      if (saved) return JSON.parse(saved);
      throw e;
    }
  }, []);
  const { data: profile, loading, reload: loadProfile, setData: setProfile } =
    useAsyncData(fetchProfile);

  // Fill the form once the profile lands (the <Form> is behind the loading gate).
  useEffect(() => {
    if (!profile) return;
    form.setFieldsValue({
      fullName: profile.fullName,
      email:    profile.email,
      phone:    profile.phone,
      timezone: profile.timezone || 'UTC',
      language: profile.language || 'en',
    });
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
      // Update localStorage cache
      const saved = localStorage.getItem('fk_admin_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        localStorage.setItem('fk_admin_user', JSON.stringify({ ...parsed, fullName: updated.fullName }));
      }
      message.success('Profile updated.');
    } catch {
      message.error("Couldn't update your profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }} className="fade-in">
      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
          <div style={{ marginTop: 16, color: 'var(--fk-text-muted)' }}>Loading your profile…</div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div style={{ marginBottom: 4 }}>
            <h2 className="fk-page-title" style={{ margin: 0 }}>Profile</h2>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Your name, contact details and regional preferences</div>
          </div>

          <Row gutter={[24, 24]}>
            {/* Left: summary card */}
            <Col xs={24} md={8}>
              <div className="fk-card" style={{ padding: '40px 24px', textAlign: 'center', height: '100%' }}>
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: 24 }}>
                  <Avatar
                    size={120}
                    src={avatarDataUri(profile?.fullName || 'Agent')}
                    style={{ border: '4px solid var(--fk-surface)', boxShadow: 'var(--fk-shadow-md)' }}
                  />
                  <div style={{
                    position: 'absolute', bottom: 4, right: 4,
                    width: 32, height: 32, borderRadius: '50%',
                    background: 'var(--fk-primary)', border: '3px solid var(--fk-surface)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: 'var(--fk-shadow-sm)'
                  }}>
                    <ShieldCheck size={14} color="var(--fk-on-primary)" />
                  </div>
                </div>

                <h3 style={{ fontSize: 20, fontWeight: 600, color: 'var(--fk-text-primary)', margin: '0 0 4px' }}>
                  {profile?.fullName || 'Agent'}
                </h3>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--fk-text-muted)', marginBottom: 20 }}>
                  {profile?.role?.replace('_', ' ') || 'Agent'}
                </div>

                <Tag color="success">Active</Tag>

                <div style={{ margin: '32px 0', height: '1px', background: 'var(--fk-border)' }}></div>

                <Space direction="vertical" size={16} style={{ width: '100%', textAlign: 'left' }}>
                  <InfoRow icon={<Mail size={16} />} label="Email" value={profile?.email} />
                  <InfoRow icon={<Smartphone size={16} />} label="Phone" value={profile?.phone || '—'} />
                  <InfoRow icon={<Globe size={16} />} label="Timezone" value={profile?.timezone || 'UTC'} />
                  <InfoRow icon={<Calendar size={16} />} label="Joined" value={formatDate(profile?.createdAt)} />
                </Space>
              </div>
            </Col>

            {/* Right: edit form */}
            <Col xs={24} md={16}>
              <div className="fk-card" style={{ padding: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
                   <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--fk-bg)', border: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Edit3 size={18} color="var(--fk-primary)" />
                   </div>
                   <div>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Personal information</h4>
                      <div style={{ fontSize: 12, color: 'var(--fk-text-secondary)', fontWeight: 500 }}>Update your name and regional settings</div>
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
                        label="Full name"
                        name="fullName"
                        rules={[{ required: true, message: 'Required' }]}
                      >
                        <Input
                          prefix={<User size={16} color="var(--fk-text-muted)" />}
                          placeholder="Your full name"
                          size="large"
                          style={{ height: 40, borderRadius: 8 }}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        label="Email"
                        name="email"
                      >
                        <Input
                          prefix={<Mail size={16} color="var(--fk-text-muted)" />}
                          disabled
                          size="large"
                          style={{ height: 40, borderRadius: 8, background: 'var(--fk-bg)' }}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={24}>
                    <Col span={12}>
                      <Form.Item
                        label="Phone"
                        name="phone"
                      >
                        <Input
                          prefix={<Smartphone size={16} color="var(--fk-text-muted)" />}
                          placeholder="+971 50 000 0000"
                          size="large"
                          style={{ height: 40, borderRadius: 8 }}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item label="Role">
                        <Input
                          prefix={<ShieldCheck size={16} color="var(--fk-text-muted)" />}
                          value={profile?.role?.replace('_', ' ') || 'Agent'}
                          disabled
                          size="large"
                          style={{ height: 40, borderRadius: 8, background: 'var(--fk-bg)' }}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={24}>
                    <Col span={12}>
                      <Form.Item label="Timezone" name="timezone">
                        <Select
                          size="large"
                          style={{ height: 40 }}
                          options={TIMEZONES.map(tz => ({ value: tz, label: tz }))}
                          showSearch
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item label="Language" name="language">
                        <Select
                          size="large"
                          style={{ height: 40 }}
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
                      style={{ borderRadius: 8, paddingInline: 32, height: 44, fontSize: 14 }}
                    >
                      Save changes
                    </Button>
                    <Button
                      size="large"
                      onClick={() => loadProfile()}
                      style={{ borderRadius: 8, height: 44 }}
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
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)' }}>{label}</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{value}</div>
      </div>
    </div>
  );
}
