import React, { useCallback, useEffect, useState } from 'react';
import {
  Typography, Row, Col, Table, Card, Tag, Button, Modal, Form, Input, Alert, Popconfirm, App,
} from 'antd';
import { Smartphone, Plus, Copy, Trash2, RefreshCw } from 'lucide-react';
import { getForwarderDevices, createForwarderDevice, revokeForwarderDevice } from '../api';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;

const ago = (iso) => {
  if (!iso) return 'never';
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

export default function Forwarder() {
  const { message } = App.useApp();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [creating, setCreating] = useState(false);
  const [newToken, setNewToken] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    getForwarderDevices()
      .then((r) => setRows(Array.isArray(r) ? r : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async (v) => {
    setCreating(true);
    try {
      const res = await createForwarderDevice(v.label);
      setNewToken({ label: res.label, token: res.token });
      setOpen(false);
      form.resetFields();
      load();
    } catch (e) {
      message.error(e?.message || 'Could not create the device');
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (id) => {
    try { await revokeForwarderDevice(id); message.success('Device revoked'); load(); }
    catch (e) { message.error(e?.message || 'Could not revoke'); }
  };

  const copy = async (t) => {
    try { await navigator.clipboard.writeText(t); message.success('Token copied'); }
    catch { message.error('Copy failed — select the token and copy manually'); }
  };

  const cols = [
    { title: 'Device', dataIndex: 'label', render: (v) => <Text strong>{v || '—'}</Text> },
    { title: 'Status', dataIndex: 'revoked', render: (r) => r ? <Tag>Revoked</Tag> : <Tag color="green">Active</Tag> },
    { title: 'Last forwarded', dataIndex: 'lastSeenAt', render: (v) => <Text type="secondary" style={{ fontSize: 12 }}>{ago(v)}</Text> },
    { title: 'Added', dataIndex: 'createdAt', render: (v) => <Text type="secondary" style={{ fontSize: 12 }}>{v ? dayjs(v).format('DD MMM YYYY') : '—'}</Text> },
    { title: '', key: 'act', align: 'right', render: (_, r) => r.revoked ? null : (
      <Popconfirm title="Revoke this device?" description="Its token stops working immediately." okText="Revoke" okButtonProps={{ danger: true }} onConfirm={() => revoke(r.id)}>
        <Button size="small" type="text" danger icon={<Trash2 size={13} />} />
      </Popconfirm>
    ) },
  ];

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Smartphone size={18} />SMS Forwarder</span>
          </Title>
          <Text type="secondary">Devices that forward your bKash / Nagad / Rocket payment SMS to FastKesh.</Text>
        </div>
        <span style={{ display: 'inline-flex', gap: 8 }}>
          <Button icon={<RefreshCw size={14} />} onClick={load}>Refresh</Button>
          <Button type="primary" icon={<Plus size={14} />} onClick={() => { setNewToken(null); setOpen(true); }}>Add device</Button>
        </span>
      </div>

      <Card size="small" style={{ marginBottom: 16, background: 'var(--fk-surface-2)' }}>
        <Paragraph type="secondary" style={{ marginBottom: 0, fontSize: 13 }}>
          Install the FastKesh SMS-forwarder app on the phone whose SIM receives your wallet's
          payment texts, add a device here, and paste the token into the app. Each incoming
          "you received Tk…" SMS is then matched to the customer's payment automatically.
          Lost the phone? Revoke its device — nothing else is affected.
        </Paragraph>
      </Card>

      {newToken && (
        <Alert
          type="success" showIcon closable onClose={() => setNewToken(null)}
          style={{ marginBottom: 16 }}
          message={`Token for "${newToken.label}" — copy it now`}
          description={
            <div>
              <div style={{ fontFamily: 'var(--fk-font-mono, monospace)', fontSize: 12, wordBreak: 'break-all', margin: '6px 0' }}>{newToken.token}</div>
              <Button size="small" icon={<Copy size={12} />} onClick={() => copy(newToken.token)}>Copy token</Button>
              <Text type="secondary" style={{ marginLeft: 10, fontSize: 12 }}>Paste into the app's setup screen. It will not be shown again.</Text>
            </div>
          }
        />
      )}

      <Row gutter={[16, 16]}>
        <Col span={24}>
          <div className="fk-card">
            <div className="fk-card-header"><div className="fk-card-title">{rows.length} device{rows.length !== 1 ? 's' : ''}</div></div>
            <Table
              dataSource={rows} columns={cols} rowKey="id" size="small" loading={loading} pagination={false}
              locale={{ emptyText: 'No devices yet — add one for the phone that receives your wallet SMS.' }}
            />
          </div>
        </Col>
      </Row>

      <Modal
        title="Add a forwarder device"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        okText="Create token"
        confirmLoading={creating}
        forceRender
      >
        <Form form={form} layout="vertical" onFinish={add} style={{ marginTop: 12 }}>
          <Form.Item name="label" label="Device name"
                     rules={[{ required: true, message: 'Name this device' }, { max: 120 }]}
                     tooltip="So you can tell your devices apart, e.g. 'Pixel 7 — shop counter'.">
            <Input placeholder="Pixel 7 — shop counter" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
