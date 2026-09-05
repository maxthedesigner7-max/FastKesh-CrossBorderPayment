import React, { useState } from 'react';
import { Form, Input, Button, Typography, Space, App, Checkbox, Tag } from 'antd';
import { Lock, Mail, ArrowRight, Store, ShieldCheck, Globe, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api';
import { useAuth } from '../context/AuthContext';
import FastKeshLogo from '../components/FastKeshLogo';

const { Title, Text } = Typography;

export default function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const { message: msg } = App.useApp();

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
        msg.info('Identity verification required: Enter your 6-digit MFA code');
        return;
      }

      localStorage.setItem('fk_merchant_token', res.token);
      localStorage.setItem('fk_merchant_user', JSON.stringify(res.user));
      setUser(res.user);
      msg.success('Handshake successful');
      setTimeout(() => navigate('/'), 100);
    } catch (e) {
      msg.error(e.message || 'Invalid credentials or access node');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      background: 'var(--fk-surface-2)',
      backgroundImage: 'linear-gradient(#f1f5f9 1px, transparent 1px), linear-gradient(90deg, #f1f5f9 1px, transparent 1px)',
      backgroundSize: '40px 40px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      
      {/* Decorative Branding Orbs (Subtle Light) */}
      <div style={{ position: 'absolute', top: '-10%', left: '-5%', width: '40%', height: '40%', background: 'radial-gradient(circle, rgba(34, 197, 94, 0.03) 0%, transparent 70%)', filter: 'blur(60px)' }} />
      <div style={{ position: 'absolute', bottom: '-10%', right: '-5%', width: '40%', height: '40%', background: 'radial-gradient(circle, rgba(59, 130, 246, 0.03) 0%, transparent 70%)', filter: 'blur(60px)' }} />

      <div className="fade-in" style={{ width: '95%', maxWidth: 360, padding: '20px', zIndex: 10 }}>
        
        {/* The Official Logo — Compact & Impactful */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
           <FastKeshLogo width={280} />
        </div>

        {/* The Ultra-Compact Card */}
        <div style={{ 
          background: 'var(--fk-surface)', 
          padding: '32px 24px', 
          borderRadius: 20,
          border: '1px solid var(--fk-border)',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 10px 10px -5px rgba(0, 0, 0, 0.02)'
        }}>
          
          <div style={{ marginBottom: 24, textAlign: 'center' }}>
            <Title level={4} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', fontSize: 20, letterSpacing: '-0.5px' }}>
              Welcome back
            </Title>
            <Text type="secondary" style={{ fontSize: 13 }}>Enter credentials to proceed</Text>
          </div>

          <Form layout="vertical" onFinish={handleFinish} requiredMark={false}>
            {!requiresMfa ? (
              <>
                <Form.Item 
                  name="email" 
                  label={<span style={{ fontWeight: 600, fontSize: 12, color: 'var(--fk-text-muted)' }}>Username</span>}
                  rules={[{ required: true, type: 'email', message: 'Please enter a valid email' }]}
                  style={{ marginBottom: 16 }}
                >
                  <Input 
                    prefix={<Mail size={14} color="#94a3b8" style={{ marginRight: 4 }} />} 
                    placeholder="merchant@fastkesh.com"
                    style={{ height: 44, borderRadius: 10, border: '1px solid var(--fk-border)', background: '#fcfdfe' }}
                  />
                </Form.Item>
    
                <Form.Item 
                  name="password" 
                  label={<span style={{ fontWeight: 600, fontSize: 12, color: 'var(--fk-text-muted)' }}>Password</span>}
                  rules={[{ required: true, message: 'Password is required' }]}
                  style={{ marginBottom: 20 }}
                >
                  <Input.Password 
                    prefix={<Lock size={14} color="#94a3b8" style={{ marginRight: 4 }} />} 
                    placeholder="••••••••"
                    style={{ height: 44, borderRadius: 10, border: '1px solid var(--fk-border)', background: '#fcfdfe' }}
                  />
                </Form.Item>
    
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                  <Form.Item name="remember" valuePropName="checked" noStyle>
                    <Checkbox style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Maintain session</Checkbox>
                  </Form.Item>
                  <Tag color="success" style={{ borderRadius: 4, border: 'none', background: '#f0fdf4', color: '#16a34a', fontSize: 10, fontWeight: 700 }}>
                    SECURED
                  </Tag>
                </div>
              </>
            ) : (
              <div style={{ animation: 'slideUp 0.4s ease' }}>
                <Form.Item 
                  name="mfaCode" 
                  label={<span style={{ fontWeight: 700, fontSize: 11, color: '#22c55e', letterSpacing: '0.5px' }}>SECURE ACCESS CODE</span>}
                  rules={[{ required: true, len: 6, message: 'Enter your 6-digit MFA code' }]}
                  style={{ marginBottom: 24 }}
                >
                  <Input 
                    prefix={<ShieldCheck size={18} color="#22c55e" style={{ marginRight: 8 }} />} 
                    placeholder="000000"
                    autoFocus
                    style={{ height: 56, borderRadius: 12, border: '2px solid #22c55e', background: '#f0fdf4', fontSize: 24, fontWeight: 800, textAlign: 'center', letterSpacing: '8px' }}
                  />
                </Form.Item>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                   <Text type="secondary" style={{ fontSize: 12 }}>Check your mobile authenticator app</Text>
                </div>
              </div>
            )}

            <Button 
              type="primary" 
              htmlType="submit" 
              loading={loading}
              block
              style={{ 
                height: 48, 
                borderRadius: 10, 
                background: '#22c55e', 
                border: 'none',
                fontSize: 15,
                fontWeight: 700,
                boxShadow: '0 8px 16px -4px rgba(34, 197, 94, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              {requiresMfa ? 'Verify & Login' : 'Authorize Access'} <ArrowRight size={16} />
            </Button>
          </Form>
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 24, textAlign: 'center', width: '100%' }}>
        <Text style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>&copy; {new Date().getFullYear()} FastKesh Merchant Services.</Text>
      </div>
    </div>
  );
}
