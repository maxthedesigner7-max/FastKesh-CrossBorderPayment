import React, { useState } from 'react';
import dayjs from 'dayjs';
import {
  Typography, Space, Row, Col, Table, Tag, Button,
  Modal, Form, Input, App, InputNumber, Select, Divider
} from 'antd';
import {
  CheckCircle2,
  Clock,
  Banknote,
  PlusCircle,
  Wallet,
  Activity,
  ChevronRight,
  Hash,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { getDeposits, submitDepositRequest } from '../api';
import { fmtUSD } from '@fastkesh/shared/utils.js';
import useServerTable, { countOf, amountOf } from '@fastkesh/shared/useServerTable.js';

const STATUSES = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'MATCHED'];

const { Text } = Typography;

export default function AgentDeposits() {
  const [status, setStatus] = useState('ALL');
  const { rows, summary, loading, pagination, reload: loadData } =
    useServerTable(getDeposits, { pageSize: 10, filters: { status } });
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [depositForm] = Form.useForm();
  const { message } = App.useApp();

  const handleDepositSubmit = async (values) => {
    try {
      await submitDepositRequest(values);
      message.success('Float request submitted. An admin will review it shortly.');
      setIsDepositModalOpen(false);
      depositForm.resetFields();
      loadData();
    } catch {
      message.error("Couldn't submit your float request");
    }
  };

  const columns = [
    {
      title: 'Reference',
      key: 'ref',
      width: 280,
      render: (_, r) => (
        <Space size={14}>
          <div style={{ width: 40, height: 40, background: 'var(--fk-bg)', border: '1px solid var(--fk-border)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Banknote size={18} color="var(--fk-primary)" />
          </div>
          <div>
            <Text strong style={{ fontSize: 13, color: 'var(--fk-text-primary)' }}>{r.agentReference || 'Float top-up'}</Text>
            <div style={{ fontSize: 10, color: 'var(--fk-text-secondary)', fontWeight: 500 }}>Initiated {dayjs(r.createdAt).format('MMM DD, HH:mm')}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Amount',
      key: 'amount',
      align: 'right',
      render: (_, r) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>{fmtUSD(r.amount)}</div>
          <Text style={{ fontSize: 10, fontWeight: 600, color: 'var(--fk-text-muted)' }}>USD</Text>
        </div>
      )
    },
    {
      title: 'Bank reference',
      dataIndex: 'bankTxnId',
      render: (v) => (
        <Space size={6}>
          <Hash size={12} color="var(--fk-text-muted)" />
          <Text style={{ fontSize: 11, color: 'var(--fk-text-primary)', fontFamily: 'var(--fk-font-mono)', fontWeight: 600 }}>{v || 'Pending'}</Text>
        </Space>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      align: 'center',
      render: (v) => {
        const config = {
          PENDING:  { color: 'warning', label: 'Pending review' },
          APPROVED: { color: 'success', label: 'Approved' },
          REJECTED: { color: 'error', label: 'Rejected' },
        };
        const c = config[v] || config.PENDING;
        return <Tag color={c.color} style={{ borderRadius: 6, fontWeight: 600, padding: '2px 10px', border: 'none', fontSize: 10 }}>{c.label}</Tag>;
      }
    },
    {
      title: '',
      key: 'actions',
      align: 'right',
      render: (_, r) => <Button type="text" icon={<ChevronRight size={18} color="var(--fk-border)" />} onClick={() => openDetailModal(r)} />
    }
  ];

  const openDetailModal = (txn) => {
    setSelectedTxn(txn);
    setIsDetailModalOpen(true);
  };

  // Totals over every float request, from the server rollup.
  const totalSettled = amountOf(summary, 'APPROVED', 'USD') + amountOf(summary, 'APPROVED', 'BDT');
  const pendingCount = countOf(summary, 'PENDING');
  const approvedCount = countOf(summary, 'APPROVED');

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }} className="fade-in">

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div>
          <h2 className="fk-page-title" style={{ margin: 0 }}>Float requests</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Request float top-ups and track their settlement status</div>
        </div>
        <Button
          type="primary"
          icon={<PlusCircle size={16} />}
          onClick={() => setIsDepositModalOpen(true)}
          style={{ height: 42, borderRadius: 8, padding: '0 24px', fontWeight: 600, fontSize: 13 }}
        >
          Add float
        </Button>
      </div>

      {/* KPI bar */}
      <Row gutter={[20, 20]}>
        {[
          { label: 'Total added', value: fmtUSD(totalSettled), icon: Wallet, color: 'var(--fk-primary)', bg: 'var(--fk-primary-bg)' },
          { label: 'Pending review', value: pendingCount, icon: Clock, color: 'var(--fk-warning)', bg: 'var(--fk-warning-soft)' },
          { label: 'Approved', value: approvedCount, icon: CheckCircle2, color: 'var(--fk-success)', bg: 'var(--fk-success-soft)' },
          { label: 'Requests', value: summary?.total || 0, icon: Activity, color: 'var(--fk-info)', bg: 'var(--fk-info-soft)' },
        ].map((s, i) => (
          <Col xs={24} sm={12} lg={6} key={i}>
            <div className="fk-card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                 <div style={{ width: 32, height: 32, borderRadius: 8, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <s.icon size={16} color={s.color} />
                 </div>
                 <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)' }}>{s.label}</span>
              </div>
              <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--fk-text-primary)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{s.value}</div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Table */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Banknote size={16} color="var(--fk-primary)" />
              <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--fk-text-primary)' }}>Requests</span>
           </div>
           <Space>
              <Select size="small" value={status} onChange={setStatus} style={{ width: 150 }}
                      options={STATUSES.map((v) => ({ value: v, label: v === 'ALL' ? 'All statuses' : v }))} />
              <Divider type="vertical" />
              <Button size="small" type="text" icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />} onClick={loadData} style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-primary)' }}>Refresh</Button>
           </Space>
        </div>
        <Table
          columns={columns}
          dataSource={rows}
          loading={loading}
          rowKey="id"
          pagination={{ ...pagination, position: ['bottomRight'] }}
          className="fk-table-refined"
          size="middle"
          onRow={(record) => ({
            onClick: () => openDetailModal(record),
            style: { cursor: 'pointer' }
          })}
        />
      </div>

      {/* Add float modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={18} color="var(--fk-primary)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Add operating float</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)' }}>Request additional float from the admin team</div>
            </div>
          </div>
        }
        open={isDepositModalOpen}
        onCancel={() => setIsDepositModalOpen(false)}
        onOk={() => depositForm.submit()}
        okText="Submit request"
        width={480}
        centered
        okButtonProps={{ style: { height: 40, borderRadius: 8 } }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8 } }}
        forceRender
      >
        <Form form={depositForm} layout="vertical" onFinish={handleDepositSubmit} style={{ marginTop: 20 }}>
          <Form.Item name="amount" label="Amount (BDT)" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%', height: 40, borderRadius: 8, fontSize: 15 }} prefix={<span style={{ color: 'var(--fk-text-muted)' }}>৳</span>} placeholder="1,000,000.00" />
          </Form.Item>
          <Form.Item name="currency" hidden initialValue="BDT"><Input /></Form.Item>
          <Form.Item name="paymentMethod" label="Settlement rail" initialValue="CRYPTO_USDT">
            <Select size="large" style={{ height: 40 }} options={[
              { label: 'USDT (TRC-20)', value: 'CRYPTO_USDT' },
              { label: 'USDC (ERC-20)', value: 'CRYPTO_USDC' },
              { label: 'Local bank wire', value: 'BANK_WIRE' }
            ]} />
          </Form.Item>
          <Form.Item name="referenceId" label="Bank reference or transaction hash" rules={[{ required: true }]}>
            <Input size="large" style={{ height: 40, borderRadius: 8, fontFamily: 'var(--fk-font-mono)' }} placeholder="Transaction reference" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Detail modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
              <Activity size={18} color="var(--fk-text-secondary)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Float request</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)', fontFamily: 'var(--fk-font-mono)' }}>
                {selectedTxn?.id?.toUpperCase() || 'REF-N/A'}
              </div>
            </div>
          </div>
        }
        open={isDetailModalOpen}
        onCancel={() => {
          setIsDetailModalOpen(false);
          setSelectedTxn(null);
        }}
        footer={[
          <Button key="close" type="primary" onClick={() => setIsDetailModalOpen(false)} style={{ height: 40, borderRadius: 8, paddingInline: 24 }}>
            Done
          </Button>
        ]}
        width={500}
        centered
      >
        {selectedTxn && (
          <div style={{ marginTop: 24 }}>
            <Row gutter={[24, 24]}>
              <Col span={24}>
                <div style={{ background: 'var(--fk-surface-2)', borderRadius: 12, padding: 20, border: '1px solid var(--fk-border-light)' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)' }}>Status</span>
                      <Tag color={selectedTxn.status === 'APPROVED' ? 'success' : (selectedTxn.status === 'PENDING' ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 11, fontWeight: 600, padding: '4px 10px', border: 'none' }}>
                        {selectedTxn.status || 'Unknown'}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
                            {fmtUSD(selectedTxn.amount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Amount (USD)</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>
                            {selectedTxn.paymentMethod}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Settlement rail</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Bank reference</div>
                   <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)', fontFamily: 'var(--fk-font-mono)' }}>{selectedTxn.bankTxnId || 'Pending'}</div>
                </div>
              </Col>

              <Col span={24}><Divider style={{ margin: '8px 0' }} /></Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 10, border: '1px dashed var(--fk-border)' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 8 }}>Timeline</div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Clock size={14} color="var(--fk-text-muted)" />
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>
                           {dayjs(selectedTxn.createdAt).format('MMM D, YYYY HH:mm:ss')}
                        </span>
                      </div>
                      {selectedTxn.status === 'APPROVED' && (
                        <Tag style={{ borderRadius: 6, fontSize: 10, fontWeight: 600, background: 'var(--fk-success-soft)', color: 'var(--fk-success)', border: 'none' }}>
                           Added to float
                        </Tag>
                      )}
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={14} color="var(--fk-success)" />
                      <span style={{ fontSize: 11, color: 'var(--fk-success)', fontWeight: 600 }}>Reviewed by an admin</span>
                   </div>
                </div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </Space>
  );
}
