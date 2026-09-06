import React, { useEffect, useState } from 'react';
import { 
  Typography, Space, Row, Col, Table, Tag, Button, 
  Card, Statistic, Modal, Form, Input, message, Badge, InputNumber, Select, Divider
} from 'antd';
import { 
  PlusCircle, 
  Wallet, 
  Banknote,
  History as HistoryIcon,
  TrendingUp,
  MapPin,
  ShieldCheck,
  Zap,
  ArrowDownLeft,
  ArrowUpRight,
  UserCheck,
  Coins,
  Smartphone,
  ChevronRight,
  Activity,
  Award,
  Calendar,
  Clock,
  ExternalLink,
  Lock,
  HelpCircle,
  Building,
  CheckCircle2,
  XCircle,
  ArrowDownCircle, 
  Search, 
  Filter,
  FileText,
  Info,
  TrendingDown,
  MinusCircle,
  CreditCard
} from 'lucide-react';
import { getWithdrawals, submitWithdrawalRequest, getAgentDashboard } from '../api';
import { fmtUSD, fmtBDT, usdToBdt, fmt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

export default function AgentWithdrawals() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [balance, setBalance] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [form] = Form.useForm();

  const openDetailModal = (txn) => {
    setSelectedTxn(txn);
    setIsDetailModalOpen(true);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [withdrawals, dashboard] = await Promise.all([
        getWithdrawals(),
        getAgentDashboard()
      ]);
      setData(withdrawals);
      setBalance(dashboard.currentBalance);
    } catch (e) {
      message.error('Failed to load withdrawal data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSubmit = async (values) => {
    if (values.amount > balance) {
      message.error('Insufficient balance');
      return;
    }
    try {
      await submitWithdrawalRequest(values);
      message.success('Withdrawal request submitted!');
      setIsModalOpen(false);
      form.resetFields();
      loadData();
    } catch (e) {
      message.error('Failed to submit withdrawal request');
    }
  };

  const columns = [
    {
      title: 'REQUEST ID',
      dataIndex: 'id',
      key: 'id',
      render: (id) => <Text style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-sub)', fontSize: 11, fontWeight: 600 }}>{id.substring(0, 8).toUpperCase()}</Text>
    },
    {
      title: 'AMOUNT',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount) => (
        <div style={{ textAlign: 'left' }}>
           <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-danger)' }}>-{fmtUSD(amount)}</div>
           <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtBDT(usdToBdt(amount))}</div>
        </div>
      )
    },
    {
      title: 'METHOD',
      dataIndex: 'payoutMethod',
      key: 'payoutMethod',
      render: (method) => (
        <Tag color="blue" style={{ borderRadius: 6, fontWeight: 800, fontSize: 10, border: 'none', padding: '2px 8px' }}>{method}</Tag>
      )
    },
    {
      title: 'ACCOUNT',
      dataIndex: 'accountDetails',
      key: 'accountDetails',
      render: (text) => <Text ellipsis style={{ maxWidth: 150, color: 'var(--fk-text-main)', fontSize: 12, fontWeight: 500 }}>{text}</Text>
    },
    {
      title: 'DATE',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => (
        <Space size={6}>
          <Clock size={12} color="var(--fk-text-sub)" />
          <Text style={{ color: 'var(--fk-text-sub)', fontSize: 12, fontWeight: 500 }}>{dayjs(date).format('MMM DD, HH:mm')}</Text>
        </Space>
      )
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const config = {
          PENDING: { color: 'warning', icon: <Clock size={12} />, label: 'PENDING' },
          APPROVED: { color: 'cyan', icon: <CheckCircle2 size={12} />, label: 'APPROVED' },
          COMPLETED: { color: 'success', icon: <CheckCircle2 size={12} />, label: 'COMPLETED' },
          REJECTED: { color: 'error', icon: <XCircle size={12} />, label: 'REJECTED' },
        };
        const { color, icon, label } = config[status] || config.PENDING;
        return (
          <Tag color={color} style={{ borderRadius: 6, fontWeight: 800, padding: '2px 8px', border: 'none', fontSize: 10 }}>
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
          <h2 className="fk-page-title" style={{ margin: 0 }}>Payout Management</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Cash out your commissions and available float capacity</div>
        </div>
        <Button 
          type="primary" 
          icon={<MinusCircle size={16} />} 
          onClick={() => setIsModalOpen(true)}
          style={{ height: 42, borderRadius: 10, background: 'var(--fk-danger)', border: 'none', padding: '0 24px', fontWeight: 700, fontSize: 13 }}
        >
          Request Payout
        </Button>
      </div>

      {/* Stats Grid */}
      <Row gutter={[20, 20]}>
        {[
          { label: 'Available to Withdraw', value: fmtUSD(balance), bdtValue: fmtBDT(usdToBdt(balance)), icon: Wallet, color: 'var(--fk-primary)', bg: 'var(--fk-primary-bg)', highlight: true },
          { label: 'Pending Payouts', value: fmtUSD(data.filter(d => d.status === 'PENDING').reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0)), bdtValue: fmtBDT(usdToBdt(data.filter(d => d.status === 'PENDING').reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0))), icon: Clock, color: 'var(--fk-warning)', bg: 'rgba(245, 158, 11, 0.1)' },
          { label: 'Total Withdrawn', value: fmtUSD(data.filter(d => d.status === 'COMPLETED').reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0)), bdtValue: fmtBDT(usdToBdt(data.filter(d => d.status === 'COMPLETED').reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0))), icon: CheckCircle2, color: 'var(--fk-info)', bg: 'rgba(59, 130, 246, 0.1)' },
        ].map((s, i) => (
          <Col xs={24} sm={8} key={i}>
            <div className="fk-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                 <div style={{ width: 32, height: 32, borderRadius: 8, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <s.icon size={16} color={s.color} />
                 </div>
                 <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-text-sub)', letterSpacing: '0.5px' }}>{s.label.toUpperCase()}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <div style={{ fontSize: 26, fontWeight: 900, color: s.highlight ? 'var(--fk-primary)' : 'var(--fk-text-main)', lineHeight: 1 }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {s.bdtValue}</div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Main Table */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', background: 'var(--fk-bg)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ArrowDownCircle size={16} color="var(--fk-danger)" />
              <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--fk-text-main)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Withdrawal Ledger</span>
           </div>
        </div>
        <Table 
          columns={columns} 
          dataSource={data} 
          loading={loading} 
          rowKey="id"
          pagination={{ pageSize: 8, position: ['bottomRight'] }}
          className="fk-table-refined"
          size="middle"
          onRow={(record) => ({
            onClick: () => openDetailModal(record),
            style: { cursor: 'pointer' }
          })}
        />
      </div>

      {/* Withdrawal Request Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building size={18} color="var(--fk-danger)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Initialize Payout</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>Transfer terminal funds to your external accounts</div>
            </div>
          </div>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        okText="Submit Payout Request"
        width={500}
        centered
        okButtonProps={{ style: { background: 'var(--fk-danger)', border: 'none', height: 40, borderRadius: 8, fontWeight: 700 } }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8, fontWeight: 600 } }}
        forceRender
      >
        <div style={{ padding: '16px 0', color: 'var(--fk-text-sub)', fontSize: 13, marginBottom: 20 }}>
          Provision payout for your available balance. Requests are typically audited and processed within 24 hours.
        </div>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item 
            name="amount" 
            label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>WITHDRAWAL AMOUNT (USD)</span>} 
            rules={[
              { required: true, message: 'Required' },
              { type: 'number', max: balance, message: 'Insufficient balance' }
            ]}
          >
            <InputNumber
              style={{ width: '100%', height: 44, borderRadius: 10, fontSize: 16 }}
              prefix={<span style={{ color: 'var(--fk-text-sub)' }}>$</span>}
              min={1}
            />
          </Form.Item>
          
          <Form.Item 
            name="payoutMethod" 
            label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>SETTLEMENT RAIL</span>} 
            rules={[{ required: true }]}
            initialValue="BANK"
          >
            <Select size="large" style={{ height: 44 }}>
              <Select.Option value="BANK">SWIFT/Wire Transfer</Select.Option>
              <Select.Option value="BKASH">bKash (Bangladesh)</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item 
            name="accountDetails" 
            label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>DESTINATION ACCOUNT DETAILS</span>} 
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input.TextArea rows={3} placeholder="Bank Name, IBAN/Account Number, SWIFT/IFSC, etc." style={{ borderRadius: 10 }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
              <Activity size={18} color="var(--fk-text-main)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Payout Details</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>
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
          <Button key="close" type="primary" onClick={() => setIsDetailModalOpen(false)} style={{ background: 'var(--fk-text-main)', border: 'none', height: 40, borderRadius: 8, fontWeight: 700, paddingInline: 24 }}>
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
                <div style={{ background: 'var(--fk-surface-2)', borderRadius: 16, padding: 20, border: '1px solid var(--fk-border-light)' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Payout Status</span>
                      <Tag color={['COMPLETED', 'APPROVED'].includes(selectedTxn.status) ? 'success' : (selectedTxn.status === 'REJECTED' ? 'error' : 'warning')} style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 800, padding: '4px 10px', border: 'none' }}>
                        {(selectedTxn.status || 'UNKNOWN').toUpperCase()}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--fk-danger)', letterSpacing: '-1px' }}>
                            -{fmtUSD(selectedTxn.amount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Commission Withdrawal (USD)</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--fk-text-muted)' }}>
                            {selectedTxn.payoutMethod}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Settlement Rail</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Destination Account</div>
                   <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{selectedTxn.accountDetails || 'N/A'}</div>
                </div>
              </Col>

              <Col span={24}><Divider style={{ margin: '8px 0' }} /></Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border-light)' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Timeline</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={14} color="#94a3b8" />
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>
                         {dayjs(selectedTxn.createdAt).format('MMM D, YYYY HH:mm:ss')}
                      </span>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={14} color="#10b981" />
                      <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>Verified Audit Trail</span>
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
