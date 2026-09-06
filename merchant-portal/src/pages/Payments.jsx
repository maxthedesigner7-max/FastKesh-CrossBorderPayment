import React, { useCallback, useEffect, useState } from 'react';
import {
  Row, Col, Table, Tag, Button, Modal, Form, Input, InputNumber, Select,
  Descriptions, Tooltip, App,
} from 'antd';
import { Plus, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import { fmt } from '@fastkesh/shared/utils.js';
import { getTransactions, createPayment } from '../api';
import dayjs from 'dayjs';

const STATE_COLOR = {
  INIT: 'default', ASSIGNED: 'warning', PENDING_MATCH: 'processing', VERIFIED: 'processing',
  COMPLETED: 'success', EXPIRED: 'error', DISPUTED: 'orange', REFUNDED: 'default',
};
const OPEN = new Set(['INIT', 'ASSIGNED', 'PENDING_MATCH']);

export default function Payments() {
  const { message } = App.useApp();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    getTransactions()
      .then((r) => setRows(Array.isArray(r) ? r : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const openModal = () => { setResult(null); form.resetFields(); setOpen(true); };

  const submit = async (v) => {
    setSubmitting(true);
    try {
      const res = await createPayment({
        usdAmount: v.usdAmount,
        targetCurrency: v.targetCurrency || 'BDT',
        externalId: v.externalId || undefined,
        redirectUrl: v.redirectUrl || undefined,
        callbackUrl: v.callbackUrl || undefined,
        metadata: v.metadata || undefined,
      });
      setResult(res);
      load();
    } catch (e) {
      message.error(e?.message || 'Could not create the payment');
    } finally {
      setSubmitting(false);
    }
  };

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); message.success('Link copied'); }
    catch { message.error('Copy failed — select the link and copy manually'); }
  };

  const cols = [
    {
      title: 'Reference', dataIndex: 'externalId',
      render: (v, r) => (
        <div>
          <div style={{ fontFamily: 'var(--fk-font-mono, monospace)', fontSize: 12, fontWeight: 700 }}>{v}</div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)' }}>{String(r.id).slice(0, 8)}</div>
        </div>
      ),
    },
    {
      title: 'Customer pays', dataIndex: 'localAmount', align: 'right',
      render: (v, r) => <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>৳{fmt(v)} <span style={{ color: 'var(--fk-text-muted)', fontWeight: 400 }}>{r.targetCurrency}</span></span>,
    },
    { title: 'USD', dataIndex: 'usdAmount', align: 'right', render: (v) => <span style={{ color: 'var(--fk-text-muted)' }}>${fmt(v)}</span> },
    { title: 'State', dataIndex: 'state', render: (s) => <Tag color={STATE_COLOR[s] || 'default'}>{s}</Tag> },
    { title: 'Created', dataIndex: 'createdAt', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? dayjs(v).format('DD MMM, HH:mm') : '—'}</span> },
    {
      title: 'Link', key: 'link', align: 'right',
      render: (_, r) => r.paymentPageUrl && OPEN.has(r.state) ? (
        <Tooltip title={r.paymentPageUrl}>
          <Button size="small" icon={<Copy size={13} />} onClick={() => copy(r.paymentPageUrl)}>Copy</Button>
        </Tooltip>
      ) : <span style={{ color: 'var(--fk-text-muted)', fontSize: 11 }}>—</span>,
    },
  ];

  return (
    <div className="fade-in">
      <PageHeader
        title="Payments"
        subtitle="Create a hosted checkout link for a customer, and track it to settlement."
        actions={
          <>
            <Button icon={<RefreshCw size={14} />} onClick={load}>Refresh</Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={openModal}>New payment</Button>
          </>
        }
      />

      <div className="fk-card">
        <div className="fk-card-header">
          <div className="fk-card-title">{rows.length} payment{rows.length !== 1 ? 's' : ''}</div>
        </div>
        <Table dataSource={rows} columns={cols} rowKey="id" size="small" loading={loading}
               pagination={{ pageSize: 20, showSizeChanger: false }} />
      </div>

      <Modal
        title={result ? 'Payment link ready' : 'New payment'}
        open={open}
        onCancel={() => setOpen(false)}
        footer={result
          ? [
              <Button key="another" onClick={openModal}>Create another</Button>,
              <Button key="done" type="primary" onClick={() => setOpen(false)}>Done</Button>,
            ]
          : [
              <Button key="cancel" onClick={() => setOpen(false)}>Cancel</Button>,
              <Button key="create" type="primary" loading={submitting} onClick={() => form.submit()}>Create payment</Button>,
            ]}
        forceRender
      >
        {result ? (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 8 }}>
              Send this to your customer. It shows the exact amount and confirms automatically once paid.
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Input readOnly value={result.paymentPageUrl}
                     style={{ fontFamily: 'var(--fk-font-mono, monospace)', fontSize: 12 }} />
              <Button icon={<Copy size={14} />} onClick={() => copy(result.paymentPageUrl)}>Copy</Button>
              <Button icon={<ExternalLink size={14} />} href={result.paymentPageUrl} target="_blank" rel="noreferrer">Open</Button>
            </div>
            <Descriptions column={1} size="small" style={{ marginTop: 20 }}
                          styles={{
                            label: { width: 130, fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: '.4px' },
                            content: { fontSize: 13, fontWeight: 600 },
                          }}>
              <Descriptions.Item label="Amount (USD)">${fmt(result.usdAmount)}</Descriptions.Item>
              <Descriptions.Item label="Customer pays">৳{fmt(result.localAmount)} <span style={{ color: 'var(--fk-text-muted)', fontWeight: 400 }}>({result.targetCurrency}, exact)</span></Descriptions.Item>
              <Descriptions.Item label="Reference">{result.externalId}</Descriptions.Item>
              <Descriptions.Item label="State">{result.state}</Descriptions.Item>
              {result.expiresAt && <Descriptions.Item label="Expires">{dayjs(result.expiresAt).format('DD MMM, HH:mm')}</Descriptions.Item>}
            </Descriptions>
          </div>
        ) : (
          <Form form={form} layout="vertical" onFinish={submit} style={{ marginTop: 12 }}
                initialValues={{ targetCurrency: 'BDT' }}>
            <Row gutter={16}>
              <Col span={14}>
                <Form.Item name="usdAmount" label="Amount (USD)"
                           rules={[{ required: true, message: 'Enter an amount' }, { type: 'number', min: 0.01, message: 'At least 0.01' }]}>
                  <InputNumber min={0.01} step={1} precision={2} prefix="$" style={{ width: '100%' }} placeholder="25.00" />
                </Form.Item>
              </Col>
              <Col span={10}>
                <Form.Item name="targetCurrency" label="Customer currency">
                  <Select options={[{ value: 'BDT', label: 'BDT — Bangladesh' }]} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="externalId" label="Your reference (optional)"
                       tooltip="Your own id for this payment. Left blank, we generate one.">
              <Input placeholder="order-10432" />
            </Form.Item>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="redirectUrl" label="Redirect URL (optional)">
                  <Input placeholder="https://shop.example.com/thanks" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="callbackUrl" label="Webhook URL (optional)"
                           tooltip="Overrides your account webhook for this payment only.">
                  <Input placeholder="https://shop.example.com/hooks/fastkesh" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="metadata" label="Metadata (optional)">
              <Input.TextArea rows={2} placeholder='{"cart":"10432"}' />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
}
