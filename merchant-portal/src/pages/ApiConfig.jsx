import React, { useState, useEffect } from 'react';
import { 
  Card, Button, Space, Form, Input, Popconfirm, Typography, 
  App, Switch, Row, Col, Spin, Tooltip
} from 'antd';
import { 
  Key, RefreshCcw, Globe, Lock, Copy, Eye, EyeOff, Terminal, 
  RefreshCw
} from 'lucide-react';
import { 
  getMerchantApiConfig, regenerateMerchantApiKey, updateMerchantWebhook, 
  updateMerchantSecurityIps, toggleSandboxMode, fireTestWebhook
} from '../api';

const { Title, Text } = Typography;

export default function ApiConfig() {
  const { message: msg } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [showKey, setShowKey] = useState(false);
  const [savingIps, setSavingIps] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  
  const [form] = Form.useForm();
  const [ipForm] = Form.useForm();

  const loadData = async () => {
    setLoading(true);
    try {
      const conf = await getMerchantApiConfig();
      setConfig(conf);
    } catch (e) {
      console.error("API Config load failed:", e);
      msg.error('Failed to load API configuration');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // Populate the forms once the page has rendered them (config arrives async,
  // and the <Form> elements are behind the `loading` gate until then).
  useEffect(() => {
    if (!config) return;
    form.setFieldsValue({ webhookUrl: config.webhookUrl || '' });
    ipForm.setFieldsValue({
      allowedIps: Array.isArray(config.allowedIps) ? config.allowedIps.join(', ') : (config.allowedIps || ''),
    });
  }, [config, form, ipForm]);

  const handleRegenerate = async () => {
    try {
      const res = await regenerateMerchantApiKey();
      setConfig({ ...config, apiKey: res.apiKey });
      msg.success('New API Key generated successfully');
    } catch (e) {
      msg.error('Failed to regenerate API key');
    }
  };

  const handleUpdateWebhook = async (values) => {
    try {
      await updateMerchantWebhook(values);
      msg.success('Webhook configuration updated');
    } catch (e) {
      msg.error('Failed to update webhook');
    }
  };

  const handleUpdateIps = async (values) => {
    setSavingIps(true);
    try {
      const ipList = values.allowedIps.split(',').map(s => s.trim()).filter(s => s);
      await updateMerchantSecurityIps({ allowedIps: ipList.join(', ') });
      msg.success('Security IPs updated');
    } catch (e) {
      msg.error('Failed to update security IPs');
    } finally {
      setSavingIps(false);
    }
  };

  const handleToggleSandbox = async () => {
    try {
      const res = await toggleSandboxMode();
      setConfig({ ...config, sandboxMode: res.sandboxMode });
      msg.success(`Switched to ${res.sandboxMode ? 'Sandbox' : 'Production'} mode`);
      // Reload layout state
      window.location.reload();
    } catch (e) {
      msg.error('Failed to toggle sandbox mode');
    }
  };

  const handleTestWebhook = async () => {
    setTestingWebhook(true);
    try {
      await fireTestWebhook();
      msg.success('Test webhook fired successfully');
    } catch (e) {
      msg.error('Test webhook failed');
    } finally {
      setTestingWebhook(false);
    }
  };

  if (loading) return <div style={{ padding: 100, textAlign: 'center' }}><Spin size="large" /></div>;

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 32 }}>
        <Title level={2} style={{ fontWeight: 900, color: 'var(--fk-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>Developer Hub</Title>
        <Text style={{ color: 'var(--fk-text-muted)', fontSize: 14 }}>Manage your API keys, webhooks, and secure your integration environment.</Text>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Space direction="vertical" size={24} style={{ width: '100%' }}>
            
            {/* ── Environment & API Keys ── */}
            <Card className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '24px', borderBottom: '1px solid var(--fk-border-light)', background: 'var(--fk-surface-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space>
                  <Key size={18} color="var(--fk-primary)" />
                  <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: '0.5px' }}>Authentication Credentials</span>
                </Space>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Text strong style={{ fontSize: 12, color: config?.sandboxMode ? 'var(--fk-warning)' : 'var(--fk-success)' }}>
                    {config?.sandboxMode ? 'SANDBOX MODE' : 'PRODUCTION MODE'}
                  </Text>
                  <Switch checked={config?.sandboxMode} onChange={handleToggleSandbox} size="small" />
                </div>
              </div>
              <div style={{ padding: '28px' }}>
                <Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 12 }}>Your secret API key provides full access to your merchant account. Never share it.</Text>
                <div style={{ 
                  background: 'var(--fk-surface-2)', 
                  borderRadius: 12, 
                  padding: '16px 20px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  border: '1px solid var(--fk-border)'
                }}>
                  <div style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 14, fontWeight: 700, letterSpacing: '1px' }}>
                    {showKey ? config?.apiKey : 'fk_live_••••••••••••••••••••••••••••'}
                  </div>
                  <Space>
                    <Button type="text" icon={showKey ? <EyeOff size={16} /> : <Eye size={16} />} onClick={() => setShowKey(!showKey)} />
                    <Button type="text" icon={<Copy size={16} />} onClick={() => { navigator.clipboard.writeText(config?.apiKey || ''); msg.success('Copied to clipboard'); }} />
                  </Space>
                </div>
                <div style={{ marginTop: 20 }}>
                  <Popconfirm title="Regenerate API Key?" description="Your existing key will stop working immediately." onConfirm={handleRegenerate} okText="Yes, Regenerate" cancelText="Cancel">
                    <Button danger ghost icon={<RefreshCcw size={14} />} style={{ borderRadius: 8, fontWeight: 700 }}>Regenerate Key</Button>
                  </Popconfirm>
                </div>
              </div>
            </Card>

            {/* ── Webhook Configuration ── */}
            <Card className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '24px', borderBottom: '1px solid var(--fk-border-light)', background: 'var(--fk-surface-2)' }}>
                <Space>
                  <Globe size={18} color="var(--fk-primary)" />
                  <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: '0.5px' }}>Webhook Notifications</span>
                </Space>
              </div>
              <div style={{ padding: '28px' }}>
                <Form form={form} layout="vertical" onFinish={handleUpdateWebhook}>
                  <Form.Item label={<Text strong>ENDPOINT URL</Text>} name="webhookUrl" tooltip="We'll send POST requests to this URL for all transaction events.">
                    <Input placeholder="https://api.yourdomain.com/webhooks/fastkesh" style={{ borderRadius: 8, height: 44 }} />
                  </Form.Item>
                  <Space>
                    <Button type="primary" htmlType="submit" style={{ borderRadius: 8, fontWeight: 700 }}>Save Configuration</Button>
                    <Button icon={<RefreshCw size={14} />} onClick={handleTestWebhook} loading={testingWebhook} style={{ borderRadius: 8, fontWeight: 700 }}>Fire Test Event</Button>
                  </Space>
                </Form>
              </div>
            </Card>

            {/* ── Security / IP Whitelist ── */}
            <Card className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '24px', borderBottom: '1px solid var(--fk-border-light)', background: 'var(--fk-surface-2)' }}>
                <Space>
                  <Lock size={18} color="var(--fk-primary)" />
                  <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: '0.5px' }}>Access Control</span>
                </Space>
              </div>
              <div style={{ padding: '28px' }}>
                <Form form={ipForm} layout="vertical" onFinish={handleUpdateIps}>
                  <Form.Item label={<Text strong>ALLOWED IP ADDRESSES</Text>} name="allowedIps" tooltip="Restrict API calls to these IP addresses only. Comma separated.">
                    <Input.TextArea placeholder="192.168.1.1, 45.72.11.90" rows={2} style={{ borderRadius: 10 }} />
                  </Form.Item>
                  <Button type="primary" ghost htmlType="submit" loading={savingIps} style={{ borderRadius: 8, fontWeight: 700 }}>Update IP Whitelist</Button>
                </Form>
              </div>
            </Card>

          </Space>
        </Col>

        {/* ── Documentation Column ── */}
        <Col xs={24} lg={8}>
          <div className="fk-card" style={{ height: '100%', background: '#0f172a', border: 'none', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                 <Terminal size={18} color="var(--fk-primary)" />
                 <span style={{ fontSize: 11, fontWeight: 900, color: '#fff', letterSpacing: '1.5px' }}>INTEGRATION SDK</span>
              </div>
              
              <div style={{ color: 'var(--fk-text-muted)', fontSize: 13, marginBottom: 28, lineHeight: 1.6, fontWeight: 500 }}>
                Integrate FastKesh payment rails into your infrastructure using our high-throughput REST API.
              </div>

              <div style={{ background: '#1e293b', borderRadius: 16, padding: '20px', marginBottom: 32, border: '1px solid #334155' }}>
                 <div style={{ fontSize: 9, color: 'var(--fk-primary)', fontWeight: 900, marginBottom: 16, display: 'flex', justifyContent: 'space-between', letterSpacing: '1px' }}>
                    <span>POST /api/v1/payments</span>
                    <Copy size={12} style={{ cursor: 'pointer', opacity: 0.6 }} />
                 </div>
                 <div style={{ fontSize: 12, color: '#cbd5e1', fontFamily: 'var(--fk-font-mono)', lineHeight: 1.6 }}>
                   {`{
  "amount": 100.00,
  "externalId": "ord_827",
  "targetCurrency": "BDT",
  "metadata": "{...}"
}`}
                 </div>
              </div>

              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Button block ghost style={{ borderColor: '#334155', color: '#fff', borderRadius: 12, height: 48, fontSize: 13, fontWeight: 800, letterSpacing: '0.5px' }}>
                  Full API Docs
                </Button>
                <Button block ghost style={{ borderColor: '#334155', color: '#fff', borderRadius: 12, height: 48, fontSize: 13, fontWeight: 800, letterSpacing: '0.5px' }}>
                  Node.js SDK
                </Button>
              </Space>

              <div style={{ margin: '32px 0', height: '1px', background: 'linear-gradient(to right, transparent, #334155, transparent)' }}></div>

              <div style={{ textAlign: 'center' }}>
                 <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: '#1e293b', borderRadius: 20 }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--fk-primary)', boxShadow: '0 0 12px var(--fk-primary)' }}></div>
                    <span style={{ color: 'var(--fk-text-muted)', fontSize: 10, fontWeight: 900, letterSpacing: '1px' }}>SYSTEM CORE v2.9.4</span>
                 </div>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
}
