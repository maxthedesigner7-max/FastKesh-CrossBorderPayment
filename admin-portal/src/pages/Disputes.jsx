import React, { useEffect, useState } from 'react';
import { Typography, Space, Table, Tag, Button, Form, Input, Select, Descriptions, Row, Col, Drawer, App } from 'antd';
import { ShieldAlert, CheckCircle2, Clock, Search, Gavel, AlertTriangle, RefreshCw } from 'lucide-react';
import { getAdminDisputes, resolveDispute } from '../api';
import dayjs from 'dayjs';
import KpiCard from '@fastkesh/shared/KpiCard.jsx';

const { Text } = Typography;

export default function Disputes() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');

  // Drawer/Modal state
  const [resolveDrawer, setResolveDrawer] = useState(null);
  const [form] = Form.useForm();
  const [resolving, setResolving] = useState(false);

  // Form watcher for warning banner
  const statusValue = Form.useWatch('status', form);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getAdminDisputes();
      setData(Array.isArray(res) ? res : []);
    } catch (e) {
      message.error("Couldn't load disputes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const filteredData = data.filter(d =>
    d.merchantName?.toLowerCase().includes(search.toLowerCase()) ||
    d.transactionExternalId?.toLowerCase().includes(search.toLowerCase())
  );

  const totalDisputes = data.length;
  const pendingDisputes = data.filter(d => d.status === 'PENDING' || d.status === 'INVESTIGATING').length;
  const resolvedDisputes = data.filter(d => d.status === 'RESOLVED' || d.status === 'REFUNDED').length;

  const handleResolve = async (values) => {
    setResolving(true);
    try {
      await resolveDispute(resolveDrawer.id, values);
      message.success('Dispute resolved');
      setResolveDrawer(null);
      form.resetFields();
      loadData();
    } catch (e) {
      message.error("Couldn't resolve the dispute");
    } finally {
      setResolving(false);
    }
  };

  const openDrawer = (record) => {
    setResolveDrawer(record);
    form.setFieldsValue({ status: record.status, notes: record.adminNotes });
  };

  const columns = [
    {
      title: 'Merchant',
      dataIndex: 'merchantName',
      key: 'merchantName',
      render: (text) => <Text style={{ fontWeight: 600, color: 'var(--fk-text-primary)' }}>{text}</Text>
    },
    {
      title: 'Trace ID',
      dataIndex: 'transactionExternalId',
      key: 'transactionExternalId',
      render: (ref) => <Text style={{ fontFamily: 'var(--fk-font-mono)', fontWeight: 600 }}>{ref?.toUpperCase()}</Text>
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      key: 'reason',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <AlertTriangle size={14} color={r?.toLowerCase().includes('fraud') ? 'var(--fk-danger)' : 'var(--fk-warning)'} />
          <span style={{ fontSize: 13, color: 'var(--fk-text-secondary)' }}>{r}</span>
        </div>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const config = {
          PENDING: { color: 'warning', label: 'Pending' },
          INVESTIGATING: { color: 'processing', label: 'Investigating' },
          RESOLVED: { color: 'success', label: 'Resolved' },
          REFUNDED: { color: 'purple', label: 'Refunded' },
          REJECTED: { color: 'error', label: 'Rejected' },
        };
        const { color, label } = config[status] || config.PENDING;
        return <Tag color={color} style={{ borderRadius: 6, fontWeight: 600 }}>{label}</Tag>;
      }
    },
    {
      title: 'Raised',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{dayjs(date).format('MMM DD, YYYY · HH:mm')}</span>
    },
    {
      title: '',
      align: 'right',
      key: 'actions',
      render: (_, r) => (
        <Button size="small" type="primary" ghost onClick={() => openDrawer(r)} style={{ borderRadius: 6, fontWeight: 600 }}>
          Review
        </Button>
      )
    }
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Disputes</h1>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Review claims, investigate fraud and manage refunds.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={loadData} loading={loading}>Refresh</Button>
        </Space>
      </div>

      {/* ── Stats row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}><KpiCard title="Active" value={pendingDisputes} icon={ShieldAlert} iconBg="var(--fk-danger-soft)" iconColor="var(--fk-danger)" /></Col>
        <Col xs={24} sm={8}><KpiCard title="Resolved" value={resolvedDisputes} icon={CheckCircle2} iconBg="var(--fk-success-soft)" iconColor="var(--fk-success)" /></Col>
        <Col xs={24} sm={8}><KpiCard title="Total" value={totalDisputes} icon={Clock} iconBg="var(--fk-surface-2)" iconColor="var(--fk-text-secondary)" /></Col>
      </Row>

      {/* ── Data table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Input
             placeholder="Search by merchant or trace ID"
             prefix={<Search size={14} color="var(--fk-text-muted)" />}
             style={{ width: 340, borderRadius: 8 }}
             value={search}
             onChange={e => setSearch(e.target.value)}
             allowClear
           />
        </div>
        <Table
          columns={columns}
          dataSource={filteredData}
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 15 }}
          size="small"
        />
      </div>

      {/* ── Resolution drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}><Gavel size={18} color="var(--fk-info)" /> Resolve dispute</span>}
        placement="right"
        width={550}
        onClose={() => setResolveDrawer(null)}
        open={!!resolveDrawer}
        extra={
          <Space>
            <Button onClick={() => setResolveDrawer(null)}>Cancel</Button>
            <Button type="primary" onClick={() => form.submit()} loading={resolving}>Submit</Button>
          </Space>
        }
      >
        {resolveDrawer && (
          <div>
            <div style={{ padding: 16, background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border)', marginBottom: 24 }}>
               <Descriptions size="small" column={1} labelStyle={{ fontWeight: 600, color: 'var(--fk-text-muted)' }}>
                 <Descriptions.Item label="Merchant">{resolveDrawer.merchantName}</Descriptions.Item>
                 <Descriptions.Item label="Trace ID"><span style={{ fontFamily: 'var(--fk-font-mono)' }}>{resolveDrawer.transactionExternalId}</span></Descriptions.Item>
                 <Descriptions.Item label="Reason">{resolveDrawer.reason}</Descriptions.Item>
               </Descriptions>
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Resolution</h3>
            <Form form={form} layout="vertical" onFinish={handleResolve}>
              <Form.Item name="status" label="Outcome" rules={[{ required: true }]}>
                <Select size="large" options={[
                  { label: 'Keep investigating', value: 'INVESTIGATING' },
                  { label: 'Resolve — no refund', value: 'RESOLVED' },
                  { label: 'Approve refund', value: 'REFUNDED' },
                  { label: 'Reject — invalid claim', value: 'REJECTED' }
                ]} />
              </Form.Item>
              <Form.Item name="notes" label="Notes" rules={[{ required: true }]}>
                <Input.TextArea rows={5} placeholder="The findings and the reason for this outcome" style={{ borderRadius: 8 }} />
              </Form.Item>

              {statusValue === 'REFUNDED' && (
                <div style={{ padding: '16px', background: 'var(--fk-warning-soft)', borderRadius: 8, display: 'flex', gap: 12, marginTop: 8 }}>
                  <AlertTriangle color="var(--fk-warning)" size={24} style={{ flexShrink: 0 }} />
                  <div>
                    <Text strong style={{ color: 'var(--fk-warning)', fontSize: 14 }}>This refunds the customer</Text>
                    <div style={{ fontSize: 13, color: 'var(--fk-text-secondary)', marginTop: 4 }}>
                      It reverses the ledger entries across the network, and commission is clawed back.
                    </div>
                  </div>
                </div>
              )}
            </Form>
          </div>
        )}
      </Drawer>
    </div>
  );
}
