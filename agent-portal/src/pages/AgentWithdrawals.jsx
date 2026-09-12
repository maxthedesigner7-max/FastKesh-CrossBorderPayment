import React, { useCallback, useEffect, useState } from 'react';
import {
  Typography, Space, Row, Col, Table, Tag, Button,
  Modal, Form, Input, message, InputNumber, Select, Divider
} from 'antd';
import {
  Wallet,
  ShieldCheck,
  ChevronRight,
  Activity,
  Clock,
  Building,
  CheckCircle2,
  XCircle,
  ArrowDownCircle,
  MinusCircle
} from 'lucide-react';
import { getWithdrawals, submitWithdrawalRequest, getAgentDashboard } from '../api';
import { fmtUSD, fmtBDT, usdToBdt } from '@fastkesh/shared/utils.js';
import useServerTable, { amountOf } from '@fastkesh/shared/useServerTable.js';
import dayjs from 'dayjs';

const { Text } = Typography;

const STATUSES = ['ALL', 'PENDING', 'APPROVED', 'COMPLETED', 'REJECTED'];

export default function AgentWithdrawals() {
  const [status, setStatus] = useState('ALL');
  const { rows, summary, loading, pagination, reload: reloadRows } =
    useServerTable(getWithdrawals, { pageSize: 8, filters: { status } });
  const [balance, setBalance] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [form] = Form.useForm();

  const openDetailModal = (txn) => {
    setSelectedTxn(txn);
    setIsDetailModalOpen(true);
  };

  const loadData = useCallback(() => {
    reloadRows();
    getAgentDashboard()
      .then((d) => setBalance(d.currentBalance))
      .catch(() => message.error("Couldn't load your float balance"));
  }, [reloadRows]);

  // The payout list loads itself; this only fetches the balance beside it.
  useEffect(() => {
    getAgentDashboard().then((d) => setBalance(d.currentBalance)).catch(() => {});
  }, []);

  const pendingTotal = amountOf(summary, 'PENDING', 'USD');
  const completedTotal = amountOf(summary, 'COMPLETED', 'USD');

  const handleSubmit = async (values) => {
    if (values.amount > balance) {
      message.error('Insufficient balance');
      return;
    }
    try {
      await submitWithdrawalRequest(values);
      message.success('Payout request submitted.');
      setIsModalOpen(false);
      form.resetFields();
      loadData();
    } catch {
      message.error("Couldn't submit your payout request");
    }
  };

  const columns = [
    {
      title: 'Request ID',
      dataIndex: 'id',
      key: 'id',
      render: (id) => <Text style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-secondary)', fontSize: 11, fontWeight: 600 }}>{id.substring(0, 8).toUpperCase()}</Text>
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount) => (
        <div style={{ textAlign: 'left' }}>
           <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--fk-danger)', fontVariantNumeric: 'tabular-nums' }}>-{fmtUSD(amount)}</div>
           <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 600 }}>≈ {fmtBDT(usdToBdt(amount))}</div>
        </div>
      )
    },
    {
      title: 'Method',
      dataIndex: 'payoutMethod',
      key: 'payoutMethod',
      render: (method) => (
        <Tag color="blue" style={{ borderRadius: 6, fontWeight: 600, fontSize: 10, border: 'none', padding: '2px 8px' }}>{method}</Tag>
      )
    },
    {
      title: 'Account',
      dataIndex: 'accountDetails',
      key: 'accountDetails',
      render: (text) => <Text ellipsis style={{ maxWidth: 150, color: 'var(--fk-text-primary)', fontSize: 12, fontWeight: 500 }}>{text}</Text>
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => (
        <Space size={6}>
          <Clock size={12} color="var(--fk-text-muted)" />
          <Text style={{ color: 'var(--fk-text-secondary)', fontSize: 12, fontWeight: 500 }}>{dayjs(date).format('MMM DD, HH:mm')}</Text>
        </Space>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const config = {
          PENDING: { color: 'warning', icon: <Clock size={12} />, label: 'Pending' },
          APPROVED: { color: 'cyan', icon: <CheckCircle2 size={12} />, label: 'Approved' },
          COMPLETED: { color: 'success', icon: <CheckCircle2 size={12} />, label: 'Completed' },
          REJECTED: { color: 'error', icon: <XCircle size={12} />, label: 'Rejected' },
        };
        const { color, icon, label } = config[status] || config.PENDING;
        return (
          <Tag color={color} style={{ borderRadius: 6, fontWeight: 600, padding: '2px 8px', border: 'none', fontSize: 10 }}>
            <Space size={4}>{icon} {label}</Space>
          </Tag>
        );
      }
    },
    {
      title: '',
      key: 'actions',
      align: 'right',
      render: (_, r) => <Button type="text" icon={<ChevronRight size={18} color="var(--fk-border)" />} onClick={() => openDetailModal(r)} />
    }
  ];

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }} className="fade-in">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div>
          <h2 className="fk-page-title" style={{ margin: 0 }}>Payouts</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Withdraw your available commission balance</div>
        </div>
        <Button
          type="primary"
          icon={<MinusCircle size={16} />}
          onClick={() => setIsModalOpen(true)}
          style={{ height: 42, borderRadius: 8, padding: '0 24px', fontWeight: 600, fontSize: 13 }}
        >
          Request payout
        </Button>
      </div>

      {/* Stats grid — totals over every payout, from the server rollup */}
      <Row gutter={[20, 20]}>
        {[
          { label: 'Available to withdraw', value: fmtUSD(balance), bdtValue: fmtBDT(usdToBdt(balance)), icon: Wallet, color: 'var(--fk-primary)', bg: 'var(--fk-primary-bg)', highlight: true },
          { label: 'Pending payouts', value: fmtUSD(pendingTotal), bdtValue: fmtBDT(usdToBdt(pendingTotal)), icon: Clock, color: 'var(--fk-warning)', bg: 'var(--fk-warning-soft)' },
          { label: 'Total withdrawn', value: fmtUSD(completedTotal), bdtValue: fmtBDT(usdToBdt(completedTotal)), icon: CheckCircle2, color: 'var(--fk-info)', bg: 'var(--fk-info-soft)' },
        ].map((s, i) => (
          <Col xs={24} sm={8} key={i}>
            <div className="fk-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                 <div style={{ width: 32, height: 32, borderRadius: 8, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <s.icon size={16} color={s.color} />
                 </div>
                 <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)' }}>{s.label}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <div style={{ fontSize: 23, fontWeight: 700, color: s.highlight ? 'var(--fk-primary)' : 'var(--fk-text-primary)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {s.bdtValue}</div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Main table */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', background: 'var(--fk-bg)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ArrowDownCircle size={16} color="var(--fk-danger)" />
              <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--fk-text-primary)' }}>Payout history</span>
           </div>
           <Select size="small" value={status} onChange={setStatus} style={{ width: 150, marginLeft: 'auto' }}
                   options={STATUSES.map((v) => ({ value: v, label: v === 'ALL' ? 'All statuses' : v }))} />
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

      {/* Payout request modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-danger-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building size={18} color="var(--fk-danger)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Request a payout</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)' }}>Send your available balance to an external account</div>
            </div>
          </div>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        okText="Submit request"
        width={500}
        centered
        okButtonProps={{ style: { height: 40, borderRadius: 8 } }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8 } }}
        forceRender
      >
        <div style={{ padding: '16px 0', color: 'var(--fk-text-secondary)', fontSize: 13, marginBottom: 20 }}>
          Withdraw from your available balance. Requests are usually reviewed within 24 hours.
        </div>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="amount"
            label="Amount (USD)"
            rules={[
              { required: true, message: 'Required' },
              { type: 'number', max: balance, message: 'Insufficient balance' }
            ]}
          >
            <InputNumber
              style={{ width: '100%', height: 40, borderRadius: 8, fontSize: 15 }}
              prefix={<span style={{ color: 'var(--fk-text-muted)' }}>$</span>}
              min={1}
            />
          </Form.Item>

          <Form.Item
            name="payoutMethod"
            label="Payout method"
            rules={[{ required: true }]}
            initialValue="BANK"
          >
            <Select size="large" style={{ height: 40 }}>
              <Select.Option value="BANK">SWIFT / wire transfer</Select.Option>
              <Select.Option value="BKASH">bKash</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="accountDetails"
            label="Destination account details"
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input.TextArea rows={3} placeholder="Bank name, IBAN / account number, SWIFT / IFSC, etc." style={{ borderRadius: 8 }} />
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
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Payout details</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)', fontFamily: 'var(--fk-font-mono)' }}>
                {selectedTxn?.id?.toUpperCase() || 'WD-N/A'}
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
                      <Tag color={['COMPLETED', 'APPROVED'].includes(selectedTxn.status) ? 'success' : (selectedTxn.status === 'REJECTED' ? 'error' : 'warning')} style={{ margin: 0, borderRadius: 6, fontSize: 11, fontWeight: 600, padding: '4px 10px', border: 'none' }}>
                        {selectedTxn.status || 'Unknown'}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--fk-danger)', letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
                            -{fmtUSD(selectedTxn.amount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Payout amount (USD)</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>
                            {selectedTxn.payoutMethod}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Payout method</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Destination account</div>
                   <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{selectedTxn.accountDetails || 'N/A'}</div>
                </div>
              </Col>

              <Col span={24}><Divider style={{ margin: '8px 0' }} /></Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 10, border: '1px solid var(--fk-border-light)' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 8 }}>Timeline</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={14} color="var(--fk-text-muted)" />
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>
                         {dayjs(selectedTxn.createdAt).format('MMM D, YYYY HH:mm:ss')}
                      </span>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={14} color="var(--fk-success)" />
                      <span style={{ fontSize: 11, color: 'var(--fk-success)', fontWeight: 600 }}>Audit trail recorded</span>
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
