import React, { useState } from 'react';
import { Form, Input, Button, Checkbox, Typography, App } from 'antd';
import { Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api';
import { useAuth } from '../context/AuthContext';
import FastKeshLogo from '../components/FastKeshLogo';

const { Text, Title } = Typography;

const TOKEN_KEY = 'fk_merchant_token';
const USER_KEY = 'fk_merchant_user';
const PORTAL = 'Merchant Portal';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const { message } = App.useApp();

  const [requiresMfa, setRequiresMfa] = useState(false);
  const [credentials, setCredentials] = useState(null);

  const handleFinish = async (values) => {
    setLoading(true);
    try {
      const payload = requiresMfa ? { ...credentials, mfaCode: values.mfaCode } : values;
      const res = await login(payload.email, payload.password, payload.mfaCode);

      if (res.requiresMfa) {
        setRequiresMfa(true);
        setCredentials(values);
        message.info('Enter the 6-digit code from your authenticator app');
        return;
      }

      localStorage.setItem(TOKEN_KEY, res.token);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      setUser(res.user);
      message.success('Signed in');
      navigate('/');
    } catch (e) {
      message.error(e.message || 'Sign-in failed. Check your credentials.');
    } finally {
      setLoading(false);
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
      <div className="fade-in" style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <FastKeshLogo width={200} />
        </div>

        <div style={{
          background: 'var(--fk-surface)', padding: '32px 28px', borderRadius: 16,
          border: '1px solid var(--fk-border)',
          boxShadow: 'var(--fk-shadow-lg, 0 12px 32px -8px rgba(0, 0, 0, 0.12))',
        }}>
          <div style={{ marginBottom: 24, textAlign: 'center' }}>
            <Title level={4} style={{ margin: 0, fontWeight: 700, color: 'var(--fk-text-primary)' }}>Welcome back</Title>
            <Text type="secondary" style={{ fontSize: 13 }}>Sign in to the FastKesh {PORTAL}</Text>
          </div>

          <Form layout="vertical" onFinish={handleFinish} requiredMark={false}>
            {!requiresMfa ? (
              <>
                <Form.Item
                  name="email"
                  label={<span style={{ fontWeight: 600, fontSize: 12, color: 'var(--fk-text-muted)' }}>Email</span>}
                  rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}
                  style={{ marginBottom: 16 }}
                >
                  <Input
                    prefix={<Mail size={14} style={{ color: 'var(--fk-text-muted)', marginRight: 4 }} />}
                    placeholder="you@company.com"
                    autoComplete="username"
                    style={{ height: 44, borderRadius: 10 }}
                  />
                </Form.Item>

                <Form.Item
                  name="password"
                  label={<span style={{ fontWeight: 600, fontSize: 12, color: 'var(--fk-text-muted)' }}>Password</span>}
                  rules={[{ required: true, message: 'Password is required' }]}
                  style={{ marginBottom: 18 }}
                >
                  <Input.Password
                    prefix={<Lock size={14} style={{ color: 'var(--fk-text-muted)', marginRight: 4 }} />}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    style={{ height: 44, borderRadius: 10 }}
                  />
                </Form.Item>

                <Form.Item name="remember" valuePropName="checked" style={{ marginBottom: 20 }}>
                  <Checkbox style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Keep me signed in</Checkbox>
                </Form.Item>
              </>
            ) : (
              <Form.Item
                name="mfaCode"
                label={<span style={{ fontWeight: 700, fontSize: 11, color: 'var(--fk-primary)', letterSpacing: '0.5px' }}>AUTHENTICATION CODE</span>}
                rules={[{ required: true, len: 6, message: 'Enter the 6-digit code' }]}
                style={{ marginBottom: 20 }}
              >
                <Input
                  prefix={<ShieldCheck size={18} style={{ color: 'var(--fk-primary)', marginRight: 8 }} />}
                  placeholder="000000"
                  autoFocus
                  inputMode="numeric"
                  maxLength={6}
                  style={{ height: 52, borderRadius: 12, fontSize: 22, fontWeight: 700, textAlign: 'center', letterSpacing: '8px' }}
                />
              </Form.Item>
            )}

            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              style={{ height: 46, borderRadius: 10, fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              {requiresMfa ? 'Verify' : 'Sign in'} <ArrowRight size={16} />
            </Button>
          </Form>
        </div>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <Text style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>© {new Date().getFullYear()} FastKesh</Text>
        </div>
      </div>
    </div>
  );
}
