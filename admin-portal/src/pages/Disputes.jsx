import React, { useEffect, useState } from 'react';
import { Typography, Space, Table, Tag, Button, Modal, Form, Input, Select, Descriptions, Row, Col, Drawer, App } from 'antd';
import { ShieldAlert, CheckCircle2, Clock, Search, Eye, Gavel, AlertTriangle, RefreshCw, XCircle } from 'lucide-react';
import { getAdminDisputes, resolveDispute } from '../api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

/* ── KPI Card Component ── */
function KpiCard({ title, value, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="fk-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, marginBottom: 4 }}>
            {title}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{value}</div>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={22} color={iconColor} />
        </div>
      </div>
    </div>
  );
}

export default function Disputes() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');
  
  // Drawer/Modal State
  const [resolveDrawer, setResolveDrawer] = useState(null);
  const [form] = Form.useForm();
  const [resolving, setResolving] = useState(false);

  // Form Watcher for Warning Banner
  const statusValue = Form.useWatch('status', form);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getAdminDisputes();
      setData(Array.isArray(res) ? res : []);
    } catch (e) {
      message.error('Failed to load disputes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // Filtered Data
  const filteredData = data.filter(d => 
    d.merchantName?.toLowerCase().includes(search.toLowerCase()) || 
    d.transactionExternalId?.toLowerCase().includes(search.toLowerCase())
  );

  // Stats
  const totalDisputes = data.length;
  const pendingDisputes = data.filter(d => d.status === 'PENDING' || d.status === 'INVESTIGATING').length;
  const resolvedDisputes = data.filter(d => d.status === 'RESOLVED' || d.status === 'REFUNDED').length;

  const handleResolve = async (values) => {
    setResolving(true);
    try {
      await resolveDispute(resolveDrawer.id, values);
      message.success('Dispute resolved successfully');
      setResolveDrawer(null);
      form.resetFields();
      loadData();
    } catch (e) {
      message.error('Failed to resolve dispute');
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
      render: (text) => <Text style={{ fontWeight: 700, color: 'var(--fk-text-primary)' }}>{text}</Text>
    },
    {
      title: 'Trace ID',
      dataIndex: 'transactionExternalId',
      key: 'transactionExternalId',
      render: (ref) => <Text style={{ fontFamily: 'var(--fk-font-mono)', fontWeight: 600 }}>{ref?.toUpperCase()}</Text>
    },
    {
      title: 'Severity / Reason',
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
        return <Tag color={color} style={{ borderRadius: 4, fontWeight: 700 }}>{label}</Tag>;
      }
    },
    {
      title: 'Date Raised',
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
          Review Case
        </Button>
      )
    }
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 20 }}>Compliance & Disputes</Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Arbitrate claims, investigate fraud, and manage transaction reversals.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={loadData} loading={loading}>Refresh Queue</Button>
        </Space>
      </div>

      {/* ── Stats Row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}><KpiCard title="Active Disputes" value={pendingDisputes} icon={ShieldAlert} iconBg="rgba(239,68,68,0.1)" iconColor="var(--fk-danger)" /></Col>
        <Col span={8}><KpiCard title="Resolved Cases" value={resolvedDisputes} icon={CheckCircle2} iconBg="var(--fk-success-soft)" iconColor="var(--fk-success)" /></Col>
        <Col span={8}><KpiCard title="Total Historic" value={totalDisputes} icon={Clock} iconBg="var(--fk-surface-2)" iconColor="#64748b" /></Col>
      </Row>

      {/* ── Data Table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Input 
             placeholder="Search by Merchant or Trace ID..." 
             prefix={<Search size={14} color="#94a3b8" />} 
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

      {/* ── Resolution Drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}><Gavel size={18} color="var(--fk-info)" /> Case Arbitration</span>}
        placement="right"
        width={550}
        onClose={() => setResolveDrawer(null)}
        open={!!resolveDrawer}
        extra={
          <Space>
            <Button onClick={() => setResolveDrawer(null)}>Cancel</Button>
            <Button type="primary" onClick={() => form.submit()} loading={resolving}>Submit Verdict</Button>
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

            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Arbitration Form</h3>
            <Form form={form} layout="vertical" onFinish={handleResolve}>
              <Form.Item name="status" label="Resolution Verdict" rules={[{ required: true }]}>
                <Select size="large" options={[
                  { label: 'Investigating (Hold)', value: 'INVESTIGATING' },
                  { label: 'Resolve in favor of Merchant (No Refund)', value: 'RESOLVED' },
                  { label: 'Approve Refund (Revert Funds)', value: 'REFUNDED' },
                  { label: 'Reject Dispute (Invalid Claim)', value: 'REJECTED' }
                ]} />
              </Form.Item>
              <Form.Item name="notes" label="Investigator Notes" rules={[{ required: true }]}>
                <Input.TextArea rows={5} placeholder="Detail the findings and reason for this verdict..." style={{ borderRadius: 8 }} />
              </Form.Item>
              
              {statusValue === 'REFUNDED' && (
                <div style={{ padding: '16px', background: '#fff7ed', borderRadius: 8, border: '1px solid #ffedd5', display: 'flex', gap: 12, marginTop: 8 }}>
                  <AlertTriangle color="#ea580c" size={24} style={{ flexShrink: 0 }} />
                  <div>
                    <Text strong style={{ color: '#9a3412', fontSize: 14 }}>Critical: Financial Reversal</Text>
                    <div style={{ fontSize: 13, color: '#c2410c', marginTop: 4 }}>
                      Executing this refund will automatically reverse the ledger entries across the network. Commission clawbacks will apply.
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
