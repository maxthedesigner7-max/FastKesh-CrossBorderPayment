import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Button, 
  Space, 
  Form, 
  Input, 
  Table, 
  Tag, 
  Popconfirm,
  Divider,
  message,
  Modal,
  Alert
} from 'antd';
import { 
  Key, 
  Delete,
  Globe,
  Copy,
  Eye
} from 'lucide-react';
import { 
  getApiKeys, 
  createApiKey, 
  revokeApiKey,
  getPlatformWebhooks,
  createPlatformWebhook,
  deletePlatformWebhook
} from '../api';

export default function ApiConfig() {
  const [apiKeys, setApiKeys] = useState([]);
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form] = Form.useForm();
  const [webhookForm] = Form.useForm();

  const [newKeyData, setNewKeyData] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [keys, hooks] = await Promise.all([
        getApiKeys(),
        getPlatformWebhooks()
      ]);
      setApiKeys(keys || []);
      setWebhooks(hooks || []);
    } catch (error) {
      console.error('Failed to load API config:', error);
      message.error('Failed to load configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateKey = async () => {
    try {
      const values = await form.validateFields();
      setCreating(true);
      const res = await createApiKey({ label: values.label || 'Default Key' });
      
      // Store result and show modal
      setNewKeyData(res);
      setShowModal(true);
      
      form.resetFields();
      loadData();
    } catch (error) {
      message.error('Failed to create API key');
    } finally {
      setCreating(false);
    }
  };

  const handleRevokeKey = async (id) => {
    try {
      await revokeApiKey(id);
      message.success('API key revoked successfully');
      loadData();
    } catch (error) {
      message.error('Failed to revoke API key');
    }
  };

  const handleAddWebhook = async () => {
    try {
      const values = await webhookForm.validateFields();
      await createPlatformWebhook({
        url: values.url,
        events: values.events || 'payment.succeeded'
      });
      message.success('Global Webhook added');
      webhookForm.resetFields();
      loadData();
    } catch (error) {
      message.error('Failed to add webhook');
    }
  };

  const handleDeleteWebhook = async (id) => {
    try {
      await deletePlatformWebhook(id);
      message.success('Webhook removed');
      loadData();
    } catch (error) {
      message.error('Failed to remove webhook');
    }
  };

  const renderKeyStatus = (status) => {
    const color = status === 'ACTIVE' ? 'green' : 'red';
    return <Tag color={color}>{status}</Tag>;
  };

  return (
    <Card style={{ marginBottom: 24 }} variant="borderless">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ color: 'var(--fk-text-primary)', margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>API Configuration</h2>
        <Button 
          type="primary" 
          onClick={handleCreateKey}
          loading={creating}
          icon={<Key size={16} />}
          style={{ background: '#10b981', borderColor: '#10b981', borderRadius: 10 }}
        >
          Generate New Key
        </Button>
      </div>

      {/* API Keys Management Section */}
      <Card variant="borderless" style={{ marginBottom: 32 }}>
        <h3 style={{ color: 'var(--fk-text-primary)', marginBottom: 16, fontSize: '1.25rem', fontWeight: 500 }}>Platform API Keys</h3>
        <Form form={form} layout="inline" style={{ marginBottom: 24 }}>
          <Form.Item name="label" rules={[{ required: true }]}>
            <Input placeholder="Enter a descriptive label" />
          </Form.Item>
          <Button type="primary" htmlType="submit" onClick={handleCreateKey} loading={creating} icon={<Key size={16} />}>
            Generate Key
          </Button>
        </Form>
        
        <Table
          rowKey="id"
          dataSource={apiKeys}
          loading={loading}
          size="small"
          pagination={false}
          columns={[
            { title: 'Label', dataIndex: 'label', key: 'label' },
            { title: 'Key Preview', dataIndex: 'apiKeyPrefix', key: 'apiKeyPrefix', render: (t) => <code>{t}...</code> },
            { title: 'Status', dataIndex: 'status', key: 'status', render: (s) => renderKeyStatus(s) },
            { title: 'Actions', key: 'actions', render: (_, r) => (
              <Space size="middle">
                {r.apiKey && (
                  <Button 
                    size="small" 
                    icon={<Eye size={16} />} 
                    onClick={() => {
                      Modal.info({
                        title: 'API Key Details',
                        content: (
                          <div style={{ marginTop: 20 }}>
                            <p><strong>Label:</strong> {r.label || r.businessName}</p>
                            <div style={{ background: 'var(--fk-surface-2)', padding: 16, borderRadius: 8, border: '1px solid var(--fk-border)', position: 'relative' }}>
                              <code style={{ wordBreak: 'break-all', fontWeight: 600 }}>{r.apiKey}</code>
                            </div>
                            <p style={{ marginTop: 12, fontSize: 12, color: 'var(--fk-text-muted)' }}>
                              Warning: Keep this key secure.
                            </p>
                          </div>
                        )
                      });
                    }}
                  >
                    View
                  </Button>
                )}
                <Popconfirm title="Revoke this key?" onConfirm={() => handleRevokeKey(r.id)}>
                  <Button size="small" danger icon={<Delete size={16} />}>Revoke</Button>
                </Popconfirm>
              </Space>
            )}
          ]}
        />
      </Card>

      <Divider />

      {/* Global Webhook Section */}
      <Card variant="borderless">
        <h3 style={{ color: 'var(--fk-text-primary)', marginBottom: 16, fontSize: '1.25rem', fontWeight: 500 }}>Global Webhook Subscriptions</h3>
        <Form form={webhookForm} layout="vertical" onFinish={handleAddWebhook} style={{ background: 'var(--fk-surface-2)', padding: 20, borderRadius: 12, marginBottom: 24 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end' }}>
            <Form.Item name="url" label="Endpoint URL" rules={[{ required: true }]} style={{ flex: 2, marginBottom: 0 }}>
              <Input placeholder="https://your-monitoring-service.com/webhook" />
            </Form.Item>
            <Form.Item name="events" label="Events" style={{ flex: 1, marginBottom: 0 }} initialValue="payment.succeeded">
              <Input placeholder="payment.succeeded" />
            </Form.Item>
            <Button type="primary" htmlType="submit" icon={<Globe size={16} />} style={{ background: '#10b981', borderColor: '#10b981', height: 38 }}>
              Add Endpoint
            </Button>
          </div>
        </Form>
        
        <Table
          rowKey="id"
          dataSource={webhooks}
          loading={loading}
          pagination={false}
          size="small"
          columns={[
            { title: 'Endpoint URL', dataIndex: 'url', key: 'url' },
            { title: 'Events', dataIndex: 'events', key: 'events', render: (t) => t?.split(',').map(e => <Tag key={e}>{e.trim()}</Tag>) },
            { title: 'Secret', dataIndex: 'secret', key: 'secret', render: (s) => <code>{s.substring(0, 15)}...</code> },
            { title: 'Actions', key: 'actions', render: (_, r) => (
              <Popconfirm title="Delete subscription?" onConfirm={() => handleDeleteWebhook(r.id)}>
                <Button type="text" danger icon={<Delete size={16} />} />
              </Popconfirm>
            )}
          ]}
        />
      </Card>

      <Modal
        title="New API Key Created"
        open={showModal}
        onCancel={() => setShowModal(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setShowModal(false)}>
            I have saved the key
          </Button>
        ]}
        width={600}
      >
        <Alert
          message="Security Warning"
          description="This key will only be shown once. Please copy and store it securely. If you lose it, you will need to regenerate it."
          type="warning"
          showIcon
          style={{ marginBottom: 20 }}
        />
        
        <div style={{ background: 'var(--fk-surface-2)', padding: '24px', borderRadius: 12, border: '1px solid var(--fk-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Your Secret API Key</span>
            <Button 
              type="text" 
              size="small" 
              icon={<Copy size={14} />} 
              onClick={() => {
                navigator.clipboard.writeText(newKeyData?.apiKey);
                message.success('Copied to clipboard');
              }}
            >
              Copy
            </Button>
          </div>
          <code style={{ fontSize: 16, color: 'var(--fk-text-primary)', wordBreak: 'break-all', fontWeight: 600 }}>
            {newKeyData?.apiKey}
          </code>
        </div>
      </Modal>
    </Card>
  );
}