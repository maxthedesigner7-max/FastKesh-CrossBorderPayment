import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Button, Input, Space, Tag, Typography, Divider, Alert, Tooltip, Tabs, App } from 'antd';
import { 
  Key, 
  Copy, 
  RefreshCw, 
  Eye, 
  EyeOff, 
  Webhook, 
  ShieldCheck, 
  Terminal, 
  FileCode, 
  ExternalLink,
  Lock,
  Globe
} from 'lucide-react';
import { getMerchantApiConfig, regenerateMerchantApiKey, updateMerchantWebhook } from '../api';

const { Title, Text, Paragraph } = Typography;

export default function ApiDocs() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [showKey, setShowKey] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const data = await getMerchantApiConfig();
      setConfig(data);
      setWebhookUrl(data.webhookUrl || '');
    } catch (e) {
      msg.error('Failed to load API configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    msg.success('Copied to clipboard');
  };

  const handleRegenerate = async () => {
    try {
      const data = await regenerateMerchantApiKey();
      setConfig(prev => ({ ...prev, apiKey: data.apiKey }));
      msg.success('API Key successfully rotated');
    } catch (e) {
      msg.error('Rotation failed');
    }
  };

  const handleUpdateWebhook = async () => {
    try {
      await updateMerchantWebhook({ webhookUrl });
      msg.success('Webhook endpoint updated');
    } catch (e) {
      msg.error('Update failed');
    }
  };

  const codeSnippets = {
    curl: `curl -X POST "https://api.fastkesh.com/v1/checkout" \\
  -H "Authorization: Bearer ${config?.apiKey || 'YOUR_API_KEY'}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 100.00,
    "currency": "USD",
    "orderId": "ORD-7721",
    "customer": { "email": "client@example.com" }
  }'`,
    node: `const axios = require('axios');

const createPayment = async () => {
  const response = await axios.post('https://api.fastkesh.com/v1/checkout', {
    amount: 100.00,
    currency: 'USD',
    orderId: 'ORD-7721'
  }, {
    headers: { 'Authorization': 'Bearer ${config?.apiKey || 'YOUR_API_KEY'}' }
  });
  console.log(response.data.checkoutUrl);
};`
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ fontWeight: 900, color: 'var(--fk-text-primary)', margin: 0 }}>Developer API Hub</Title>
        <Text style={{ color: 'var(--fk-text-muted)' }}>Manage your credentials and integrate FastKesh into your application rails.</Text>
      </div>

      <Row gutter={[24, 24]}>
        {/* ══ API KEYS SECTION ══ */}
        <Col xs={24} lg={16}>
          <div className="fk-card" style={{ padding: '24px', marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Key size={18} color="#6366f1" />
                </div>
                <span style={{ fontWeight: 800, fontSize: 14 }}>Production API Credentials</span>
              </div>
              <Tag color="green" style={{ borderRadius: 20, fontWeight: 700 }}>ACTIVE</Tag>
            </div>

            <div style={{ marginBottom: 24 }}>
              <Text strong style={{ fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Secret API Key</Text>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <Input.Password
                  value={config?.apiKey || 'fk_live_xxxxxxxxxxxxxxxxxxxxxxxx'}
                  visibilityToggle={{ visible: showKey, onVisibleChange: setShowKey }}
                  readOnly
                  size="large"
                  style={{ borderRadius: 10, fontFamily: 'monospace', background: 'var(--fk-surface-2)' }}
                  prefix={<Lock size={14} color="#cbd5e1" />}
                />
                <Button 
                  icon={<Copy size={16} />} 
                  onClick={() => handleCopy(config?.apiKey)} 
                  size="large" 
                  style={{ borderRadius: 10 }}
                />
                <Tooltip title="Regenerate Key">
                  <Button 
                    icon={<RefreshCw size={16} />} 
                    onClick={handleRegenerate} 
                    size="large" 
                    danger
                    style={{ borderRadius: 10 }}
                  />
                </Tooltip>
              </div>
              <Alert 
                message="Keep this key confidential. Regenerating will immediately invalidate the current key." 
                type="warning" 
                showIcon 
                style={{ marginTop: 16, borderRadius: 10, fontSize: 12 }} 
              />
            </div>

            <Divider style={{ margin: '24px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Webhook size={18} color="#10b981" />
                </div>
                <span style={{ fontWeight: 800, fontSize: 14 }}>Webhook Configuration</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <Input 
                placeholder="https://your-api.com/webhooks/fastkesh" 
                value={webhookUrl}
                onChange={e => setWebhookUrl(e.target.value)}
                size="large"
                style={{ borderRadius: 10, background: 'var(--fk-surface-2)' }}
                prefix={<Globe size={14} color="#cbd5e1" />}
              />
              <Button 
                type="primary" 
                onClick={handleUpdateWebhook} 
                size="large" 
                style={{ borderRadius: 10, background: 'var(--fk-primary)', borderColor: 'var(--fk-primary)', fontWeight: 700 }}
              >
                Save Endpoint
              </Button>
            </div>
            <p style={{ marginTop: 12, fontSize: 11, color: 'var(--fk-text-muted)' }}>
              We will send HTTP POST requests to this URL for all transaction status changes.
            </p>
          </div>

          <div className="fk-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(30, 41, 59, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileCode size={18} color="#1e293b" />
              </div>
              <span style={{ fontWeight: 800, fontSize: 14 }}>Integration Snippets</span>
            </div>
            
            <Tabs 
              defaultActiveKey="curl"
              items={[
                {
                  key: 'curl',
                  label: <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Terminal size={14}/> Shell (cURL)</div>,
                  children: (
                    <div style={{ position: 'relative' }}>
                      <pre style={{ background: '#0f172a', color: '#f8fafc', padding: '16px', borderRadius: 12, fontSize: 12, overflowX: 'auto', border: '1px solid #1e293b' }}>
                        {codeSnippets.curl}
                      </pre>
                      <Button 
                        size="small" 
                        icon={<Copy size={13} />} 
                        style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none' }}
                        onClick={() => handleCopy(codeSnippets.curl)}
                      />
                    </div>
                  )
                },
                {
                  key: 'node',
                  label: <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><FileCode size={14}/> Node.js</div>,
                  children: (
                    <div style={{ position: 'relative' }}>
                      <pre style={{ background: '#0f172a', color: '#f8fafc', padding: '16px', borderRadius: 12, fontSize: 12, overflowX: 'auto', border: '1px solid #1e293b' }}>
                        {codeSnippets.node}
                      </pre>
                      <Button 
                        size="small" 
                        icon={<Copy size={13} />} 
                        style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none' }}
                        onClick={() => handleCopy(codeSnippets.node)}
                      />
                    </div>
                  )
                }
              ]}
            />
          </div>
        </Col>

        {/* ══ SIDE INFO ══ */}
        <Col xs={24} lg={8}>
          <div className="fk-card" style={{ padding: '24px', background: '#0f172a', border: 'none', color: '#fff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <ShieldCheck size={20} color="var(--fk-primary)" />
              <span style={{ fontWeight: 800, fontSize: 14 }}>Security Hardening</span>
            </div>
            
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', marginBottom: 8 }}>IP Whitelist</div>
              <Input placeholder="Enter IP address..." style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }} />
              <Button block style={{ marginTop: 12, background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', fontWeight: 700 }}>Add Trusted IP</Button>
            </div>

            <Divider style={{ borderColor: 'rgba(255,255,255,0.1)' }} />

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>Sandbox Mode</span>
                <Tag color="orange">DISABLED</Tag>
              </div>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>
                Test your integration without moving real funds. Sandbox credentials can be generated in the Admin Portal.
              </p>
              <Button block type="primary" style={{ background: 'var(--fk-primary)', borderColor: 'var(--fk-primary)', fontWeight: 800, marginTop: 12 }}>
                Request Sandbox Access
              </Button>
            </div>
          </div>

          <Card style={{ marginTop: 24, borderRadius: 16, border: '1px solid var(--fk-border-light)' }}>
            <Title level={5} style={{ margin: 0 }}>API Documentation</Title>
            <Paragraph style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginTop: 12 }}>
              Explore our full API reference including error codes, request objects, and webhook signature verification.
            </Paragraph>
            <Button block icon={<ExternalLink size={14} />} style={{ borderRadius: 8, fontWeight: 700 }}>Open API Docs</Button>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
