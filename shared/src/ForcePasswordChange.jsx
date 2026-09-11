import React, { useState } from 'react';
import { Form, Input, Button, Typography, Alert } from 'antd';

const { Title, Text } = Typography;

const label = (t) => <span style={{ fontWeight: 600, fontSize: 12, color: 'var(--fk-text-muted)' }}>{t}</span>;

/**
 * Shown in place of the portal while the signed-in user is still on a
 * temporary (admin-issued) password. The API refuses everything else until
 * the password is changed (JwtAuthFilter), so this is the only way forward.
 *
 * Props: changePassword({ currentPassword, newPassword }) — the portal's API
 * call; onDone() — called after success; onLogout(); logo — optional node.
 */
export default function ForcePasswordChange({ changePassword, onDone, onLogout, logo, email }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async ({ currentPassword, newPassword }) => {
    setBusy(true);
    setError('');
    try {
      await changePassword({ currentPassword, newPassword });
      onDone?.();
    } catch (e) {
      setError(e?.message || 'Could not change the password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--fk-bg)',
      backgroundImage:
        'linear-gradient(var(--fk-border-light) 1px, transparent 1px), linear-gradient(90deg, var(--fk-border-light) 1px, transparent 1px)',
      backgroundSize: '40px 40px',
      padding: 20,
    }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: 400 }}>
        {logo && <div style={{ textAlign: 'center', marginBottom: 28 }}>{logo}</div>}

        <div style={{
          background: 'var(--fk-surface)', padding: '32px 28px', borderRadius: 12,
          border: '1px solid var(--fk-border)',
          boxShadow: 'var(--fk-shadow-lg, 0 12px 32px -8px rgba(0, 0, 0, 0.12))',
        }}>
          <div style={{ marginBottom: 20, textAlign: 'center' }}>
            <Title level={4} style={{ margin: 0, fontWeight: 700, color: 'var(--fk-text-primary)' }}>Set a new password</Title>
            <Text type="secondary" style={{ fontSize: 13 }}>
              {email ? <>You signed in to <b>{email}</b> with a temporary password.</> : 'You signed in with a temporary password.'}
              {' '}Choose your own to continue.
            </Text>
          </div>

          {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16, borderRadius: 8 }} />}

          <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}>
            <Form.Item name="currentPassword" label={label('Temporary password')}
              rules={[{ required: true, message: 'Enter the temporary password you signed in with' }]}>
              <Input.Password autoComplete="current-password" style={{ height: 44, borderRadius: 8 }} />
            </Form.Item>
            <Form.Item name="newPassword" label={label('New password')} extra="At least 12 characters."
              rules={[{ required: true, message: 'Choose a new password' }, { min: 12, message: 'Use at least 12 characters' }]}>
              <Input.Password autoComplete="new-password" style={{ height: 44, borderRadius: 8 }} />
            </Form.Item>
            <Form.Item name="confirm" label={label('Confirm new password')} dependencies={['newPassword']}
              rules={[
                { required: true, message: 'Repeat the new password' },
                ({ getFieldValue }) => ({
                  validator: (_, v) => (!v || v === getFieldValue('newPassword')
                    ? Promise.resolve() : Promise.reject(new Error('The passwords do not match'))),
                }),
              ]}>
              <Input.Password autoComplete="new-password" style={{ height: 44, borderRadius: 8 }} />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={busy} block style={{ height: 46, borderRadius: 8, fontWeight: 600 }}>
              Save and continue
            </Button>
          </Form>
        </div>

        {onLogout && (
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Button type="link" onClick={onLogout} style={{ fontSize: 13 }}>Sign out</Button>
          </div>
        )}
      </div>
    </div>
  );
}
