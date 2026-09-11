import React, { useState, useEffect } from 'react';
import {
  Card, Button, Space, Form, Input, Popconfirm, Typography,
  App, Switch, Row, Col, Spin, Alert
} from 'antd';
import { Key, RefreshCcw, Globe, Lock, Copy, RefreshCw } from 'lucide-react';
import {
  getMerchantApiConfig, regenerateMerchantApiKey, updateMerchantWebhook,
  updateMerchantSecurityIps, toggleSandboxMode, fireTestWebhook
} from '../api';

const { Text } = Typography;

export default function ApiConfig() {
  const { message: msg } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [newKey, setNewKey] = useState(null); // shown once, right after it is generated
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
      msg.error("Couldn't load your API configuration");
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
      setNewKey(res.apiKey);
      setConfig({ ...config, apiKeyPrefix: res.apiKey ? `${res.apiKey.slice(0, 16)}...` : config?.apiKeyPrefix });
      msg.success('New API key generated');
    } catch (e) {
      msg.error("Couldn't regenerate the API key");
    }
  };

  const handleUpdateWebhook = async (values) => {
    try {
      await updateMerchantWebhook(values);
      msg.success('Webhook URL updated');
    } catch (e) {
      msg.error(e.message || "Couldn't update the webhook");
    }
  };

  const handleUpdateIps = async (values) => {
    setSavingIps(true);
    try {
      const ipList = (values.allowedIps || '').split(',').map(s => s.trim()).filter(s => s);
      await updateMerchantSecurityIps({ allowedIps: ipList.join(', ') });
      msg.success('Allowed IPs updated');
    } catch (e) {
      msg.error("Couldn't update the allowed IPs");
    } finally {
      setSavingIps(false);
    }
  };

  const handleToggleSandbox = async () => {
    try {
      const res = await toggleSandboxMode();
      setConfig({ ...config, sandboxMode: res.sandboxMode });
      msg.success(`Switched to ${res.sandboxMode ? 'sandbox' : 'production'} mode`);
      window.location.reload();
    } catch (e) {
      msg.error("Couldn't switch mode");
    }
  };

  const handleTestWebhook = async () => {
    setTestingWebhook(true);
    try {
      await fireTestWebhook();
      msg.success('Test webhook sent');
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
        <h1 className="fk-page-title" style={{ margin: 0 }}>API keys</h1>
        <Text style={{ color: 'var(--fk-text-muted)', fontSize: 14 }}>Your API key, webhook endpoint and allowed IPs.</Text>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Space direction="vertical" size={24} style={{ width: '100%' }}>

            {/* ── Environment & API key ── */}
            <Card className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--fk-border-light)', background: 'var(--fk-surface-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space>
                  <Key size={16} color="var(--fk-primary)" />
                  <span style={{ fontWeight: 600, fontSize: 13 }}>API key</span>
                </Space>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Text strong style={{ fontSize: 12, color: config?.sandboxMode ? 'var(--fk-warning)' : 'var(--fk-success)' }}>
                    {config?.sandboxMode ? 'Sandbox mode' : 'Production mode'}
                  </Text>
                  <Switch checked={config?.sandboxMode} onChange={handleToggleSandbox} size="small" />
                </div>
              </div>
              <div style={{ padding: '24px' }}>
                <Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 12 }}>Your secret key has full access to your account. Never share it.</Text>
                {newKey && (
                  <Alert
                    type="warning"
                    showIcon
                    style={{ marginBottom: 12, borderRadius: 8 }}
                    message="Copy your new key now"
                    description="For your security we only show a secret key once. If you lose it, generate a new one."
                  />
                )}
                <div style={{
                  background: 'var(--fk-surface-2)',
                  borderRadius: 8,
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid var(--fk-border)'
                }}>
                  <div style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 14, fontWeight: 600, wordBreak: 'break-all' }}>
                    {newKey || (config?.apiKeyPrefix ? `${config.apiKeyPrefix.replace(/\.\.\.$/, '')}••••••••••••` : 'No key yet — generate one')}
                  </div>
                  {newKey && (
                    <Button type="text" icon={<Copy size={16} />} onClick={() => { navigator.clipboard.writeText(newKey); msg.success('Copied'); }} />
                  )}
                </div>
                <div style={{ marginTop: 20 }}>
                  <Popconfirm title="Generate a new API key?" description="Your existing key stops working immediately." onConfirm={handleRegenerate} okText="Generate" cancelText="Cancel">
                    <Button danger ghost icon={<RefreshCcw size={14} />} style={{ borderRadius: 8, fontWeight: 600 }}>{config?.apiKeyPrefix ? 'Roll key' : 'Generate key'}</Button>
                  </Popconfirm>
                </div>
              </div>
            </Card>

            {/* ── Webhook ── */}
            <Card className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--fk-border-light)', background: 'var(--fk-surface-2)' }}>
                <Space>
                  <Globe size={16} color="var(--fk-primary)" />
                  <span style={{ fontWeight: 600, fontSize: 13 }}>Webhook</span>
                </Space>
              </div>
              <div style={{ padding: '24px' }}>
                <Form form={form} layout="vertical" onFinish={handleUpdateWebhook}>
                  <Form.Item label="Endpoint URL" name="webhookUrl" tooltip="We POST to this URL for every transaction event.">
                    <Input placeholder="https://api.yourdomain.com/webhooks/fastkesh" style={{ borderRadius: 8, height: 44 }} />
                  </Form.Item>
                  <Space>
                    <Button type="primary" htmlType="submit" style={{ borderRadius: 8 }}>Save</Button>
                    <Button icon={<RefreshCw size={14} />} onClick={handleTestWebhook} loading={testingWebhook} style={{ borderRadius: 8 }}>Send test event</Button>
                  </Space>
                </Form>
              </div>
            </Card>

            {/* ── Allowed IPs ── */}
            <Card className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--fk-border-light)', background: 'var(--fk-surface-2)' }}>
                <Space>
                  <Lock size={16} color="var(--fk-primary)" />
                  <span style={{ fontWeight: 600, fontSize: 13 }}>Allowed IPs</span>
                </Space>
              </div>
              <div style={{ padding: '24px' }}>
                <Form form={ipForm} layout="vertical" onFinish={handleUpdateIps}>
                  <Form.Item label="Allowed IP addresses" name="allowedIps" tooltip="Restrict API calls to these IPs. Comma-separated. Blank = any.">
                    <Input.TextArea placeholder="192.168.1.1, 45.72.11.90" rows={2} style={{ borderRadius: 8 }} />
                  </Form.Item>
                  <Button type="primary" ghost htmlType="submit" loading={savingIps} style={{ borderRadius: 8 }}>Save</Button>
                </Form>
              </div>
            </Card>

          </Space>
        </Col>

        {/* ── Quick reference ── */}
        <Col xs={24} lg={8}>
          <Card className="fk-card" style={{ height: '100%' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)', marginBottom: 16 }}>Create a payment</div>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 16, lineHeight: 1.6 }}>
              Authenticate with <code>Authorization: Bearer &lt;your key&gt;</code>.
            </div>
            <pre style={{
              background: 'var(--fk-surface-2)', color: 'var(--fk-text-primary)', padding: '16px', borderRadius: 8,
              fontSize: 12, fontFamily: 'var(--fk-font-mono)', lineHeight: 1.6, overflow: 'auto', margin: 0,
              border: '1px solid var(--fk-border)'
            }}>{`POST /api/v1/payments
{
  "amount": 100.00,
  "externalId": "ord_827",
  "targetCurrency": "BDT"
}`}</pre>
            <div style={{ marginTop: 20 }}>
              <Button block style={{ borderRadius: 8 }}>Full API docs</Button>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
