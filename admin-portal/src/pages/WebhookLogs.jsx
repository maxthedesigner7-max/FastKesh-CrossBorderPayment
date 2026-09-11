import React, { useState, useEffect, useCallback } from 'react';
import { Table, Tag, Button, Input, Space, Typography, Badge, Drawer, Select, App, Modal, Form, Switch, Popconfirm, Tooltip, Alert } from 'antd';
import {
  RefreshCw,
  ChevronRight,
  Plus,
  Trash2,
  Copy,
} from 'lucide-react';
import dayjs from 'dayjs';

import useServerTable from '@fastkesh/shared/useServerTable.js';
import {
  getWebhookLogs, redeliverWebhook,
  getPlatformWebhooks, createPlatformWebhook, updatePlatformWebhook, deletePlatformWebhook,
} from '../api';

const { Text } = Typography;
const { Option } = Select;

const maskSecret = (s) => (s ? `${s.slice(0, 14)}…${s.slice(-4)}` : '—');

export default function AdminWebhookLogs() {
  const { message } = App.useApp();
  const [status, setStatus] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState(null);
  const [redelivering, setRedelivering] = useState(false);

  // Every delivery, server-paged (this used to download the whole table).
  const { rows: logs, loading, pagination, reload: loadLogs } =
    useServerTable(getWebhookLogs, { filters: { status } });

  // Platform webhooks (global outbound endpoints)
  const [hooks, setHooks] = useState([]);
  const [hooksLoading, setHooksLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addForm] = Form.useForm();
  const [adding, setAdding] = useState(false);
  const [newSecret, setNewSecret] = useState(null);

  const redeliver = async () => {
    setRedelivering(true);
    try {
      await redeliverWebhook(selectedLog.id);
      message.success('Redelivery attempted — see the status in the list');
      setSelectedLog(null);
      loadLogs();
    } catch (e) {
      message.error(e.message || "Couldn't redeliver");
    } finally {
      setRedelivering(false);
    }
  };

  const loadHooks = useCallback(async () => {
    setHooksLoading(true);
    try { setHooks(await getPlatformWebhooks()); }
    catch { setHooks([]); }
    finally { setHooksLoading(false); }
  }, []);

  useEffect(() => {
    loadHooks();
  }, [loadHooks]);

  const addHook = async (v) => {
    setAdding(true);
    try {
      const res = await createPlatformWebhook({ url: v.url.trim(), events: v.events?.trim() || null, active: true });
      setNewSecret(res.secret || null);
      setAddOpen(false);
      addForm.resetFields();
      loadHooks();
      message.success('Platform webhook added');
    } catch (e) {
      message.error(e?.message || 'Could not add the webhook');
    } finally {
      setAdding(false);
    }
  };

  const toggleHook = async (h) => {
    try {
      await updatePlatformWebhook(h.id, { url: h.url, events: h.events ?? null, active: !h.active });
      loadHooks();
    } catch (e) { message.error(e?.message || 'Could not update the webhook'); }
  };

  const removeHook = async (id) => {
    try { await deletePlatformWebhook(id); loadHooks(); message.success('Webhook removed'); }
    catch { message.error('Could not remove the webhook'); }
  };

  const copySecret = async (s) => {
    try { await navigator.clipboard.writeText(s); message.success('Secret copied'); }
    catch { message.error('Copy failed'); }
  };

  const hookCols = [
    { title: 'URL', dataIndex: 'url', render: (v) => <span style={{ fontFamily: 'var(--fk-font-mono, monospace)', fontSize: 12 }}>{v}</span> },
    { title: 'Events', dataIndex: 'events', render: (v) => v ? <Space size={4} wrap>{v.split(',').map((e) => <Tag key={e}>{e.trim()}</Tag>)}</Space> : <Tag color="blue">all</Tag> },
    { title: 'Secret', dataIndex: 'secret', render: (v) => (
      <Space size={6}>
        <span style={{ fontFamily: 'var(--fk-font-mono, monospace)', fontSize: 11 }}>{maskSecret(v)}</span>
        {v && <Tooltip title="Copy secret"><Button size="small" type="text" icon={<Copy size={12} />} onClick={() => copySecret(v)} /></Tooltip>}
      </Space>
    ) },
    { title: 'Active', dataIndex: 'active', align: 'center', render: (v, h) => <Switch size="small" checked={!!v} onChange={() => toggleHook(h)} /> },
    { title: 'Created', dataIndex: 'createdAt', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? dayjs(v).format('DD MMM, HH:mm') : '—'}</span> },
    { title: '', key: 'del', align: 'right', render: (_, h) => (
      <Popconfirm title="Remove this webhook?" okText="Remove" okButtonProps={{ danger: true }} onConfirm={() => removeHook(h.id)}>
        <Button size="small" type="text" danger icon={<Trash2 size={13} />} />
      </Popconfirm>
    ) },
  ];

  const columns = [
    {
      title: 'Merchant ID',
      dataIndex: 'merchantId',
      render: (m) => <Text strong style={{ fontSize: 13, color: 'var(--fk-primary)' }}>{(m || 'unknown').toString().toUpperCase()}</Text>
    },
    {
      title: 'Event',
      dataIndex: 'eventType',
      render: (t) => <Tag color="blue" style={{ borderRadius: 6, fontWeight: 600 }}>{t || 'event'}</Tag>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s) => {
        let color = 'default';
        if (s === 'DELIVERED') color = 'success';
        if (s === 'RETRYING') color = 'warning';
        if (s === 'FAILED') color = 'error';
        return <Tag color={color} style={{ fontWeight: 600 }}>{s}</Tag>;
      }
    },
    {
      title: 'Attempts',
      dataIndex: 'attempts',
      align: 'center',
      render: (v) => <Badge count={v} color={v > 1 ? 'var(--fk-warning)' : 'var(--fk-success)'} />
    },
    {
      title: 'Timestamp',
      dataIndex: 'createdAt',
      render: (v) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{v ? dayjs(v).format('HH:mm:ss') : '—'}</Text>
    },
    {
      title: '',
      key: 'action',
      render: (_, record) => (
        <Button
          type="text"
          icon={<ChevronRight size={16} />}
          onClick={() => setSelectedLog(record)}
        />
      )
    }
  ];

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Webhook logs</h1>
          <Text style={{ color: 'var(--fk-text-muted)' }}>Delivery status for every merchant notification.</Text>
        </div>
        <Space>
          <Select value={status} onChange={setStatus} style={{ width: 170 }}>
            <Option value="ALL">All deliveries</Option>
            <Option value="FAILED">Failed</Option>
            <Option value="RETRYING">Retrying</Option>
            <Option value="DELIVERED">Delivered</Option>
          </Select>
          <Button icon={<RefreshCw size={14} />} style={{ borderRadius: 8 }}
                  onClick={() => { loadLogs(); loadHooks(); }}>Refresh</Button>
        </Space>
      </div>

      {/* Platform webhooks — global outbound endpoints */}
      <div className="fk-card" style={{ marginBottom: 20 }}>
        <div className="fk-card-header">
          <div>
            <div className="fk-card-title">Platform webhooks</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', marginTop: 2 }}>
              Every merchant payment / payout event is also delivered to these platform-wide endpoints, signed with each endpoint's own secret.
            </div>
          </div>
          <Button type="primary" size="small" icon={<Plus size={13} />} onClick={() => { setNewSecret(null); setAddOpen(true); }}>Add endpoint</Button>
        </div>
        {newSecret && (
          <Alert
            type="success" showIcon closable onClose={() => setNewSecret(null)}
            style={{ margin: '0 16px 12px' }}
            message="Endpoint added — copy its signing secret now"
            description={
              <Space>
                <code style={{ fontSize: 12 }}>{newSecret}</code>
                <Button size="small" icon={<Copy size={12} />} onClick={() => copySecret(newSecret)}>Copy</Button>
              </Space>
            }
          />
        )}
        <Table columns={hookCols} dataSource={hooks} rowKey="id" size="small" loading={hooksLoading}
               pagination={false}
               locale={{ emptyText: 'No platform webhooks. Add one to fan out every event to your own infrastructure.' }} />
      </div>

      <div className="fk-card" style={{ padding: 0 }}>
        <Table
          columns={columns}
          dataSource={logs}
          loading={loading}
          pagination={pagination}
          rowKey="id"
          size="middle"
        />
      </div>

      <Modal
        title="Add a platform webhook"
        open={addOpen}
        onCancel={() => setAddOpen(false)}
        onOk={() => addForm.submit()}
        okText="Add endpoint"
        confirmLoading={adding}
      >
        <Form form={addForm} layout="vertical" onFinish={addHook} style={{ marginTop: 12 }}>
          <Form.Item name="url" label="Endpoint URL"
                     rules={[{ required: true, message: 'Enter a URL' }, { type: 'url', message: 'Must be a valid URL' }]}>
            <Input placeholder="https://ops.example.com/hooks/fastkesh" />
          </Form.Item>
          <Form.Item name="events" label="Events (optional)"
                     tooltip="Comma-separated event names. Leave blank to receive every event.">
            <Input placeholder="payment.succeeded,payout.completed" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={<span style={{ fontWeight: 600 }}>Webhook: {selectedLog?.id}</span>}
        width={500}
        onClose={() => setSelectedLog(null)}
        open={!!selectedLog}
      >
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ padding: '20px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border-light)' }}>
                <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Merchant ID</Text>
                  <Text strong>{selectedLog.merchantId}</Text>
               </div>
               <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Endpoint URL</Text>
                  <Text strong style={{ fontSize: 12 }}>{selectedLog.url}</Text>
               </div>
               <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Last response</Text>
                  <Tag color={(selectedLog.responseCode === 200 || selectedLog.code === 200) ? 'success' : 'error'}>HTTP {selectedLog.responseCode || selectedLog.code || '???'}</Tag>
               </div>
            </div>

            <div>
              <Text strong style={{ fontSize: 11, color: 'var(--fk-text-muted)', display: 'block', marginBottom: 12 }}>Payload</Text>
              <pre style={{ background: 'var(--fk-surface-2)', color: 'var(--fk-text-primary)', padding: '16px', borderRadius: 12, fontSize: 12, overflowX: 'auto', border: '1px solid var(--fk-border)' }}>
                {(() => {
                  try {
                    const p = typeof selectedLog.payload === 'string' ? JSON.parse(selectedLog.payload) : selectedLog.payload;
                    return JSON.stringify(p, null, 2);
                  } catch {
                    return selectedLog.payload || '{}';
                  }
                })()}
              </pre>
            </div>

            <Button block type="primary" icon={<RefreshCw size={14} />} style={{ fontWeight: 600 }}
                    onClick={redeliver} loading={redelivering}>
              Redeliver
            </Button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
