import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { 
  Typography, Space, Row, Col, Table, Tag, Button, 
  Modal, Form, Input, App, Badge, InputNumber, Select, Divider, Tooltip
} from 'antd';
import { 
  ArrowUpCircle, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search, 
  Filter,
  Banknote,
  TrendingUp,
  PlusCircle,
  Wallet,
  Activity,
  ChevronRight,
  Hash,
  RefreshCw,
  Zap,
  ShieldCheck
} from 'lucide-react';
import { getDeposits, submitDepositRequest } from '../api';
import { fmtUSD, fmt } from '@fastkesh/shared/utils.js';

const { Text } = Typography;

export default function AgentDeposits() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [depositForm] = Form.useForm();
  const { message } = App.useApp();

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getDeposits();
      setData(res);
    } catch (e) {
      message.error('Failed to load deposits');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleDepositSubmit = async (values) => {
    try {
      await submitDepositRequest(values);
      message.success('Deposit request submitted! Waiting for Admin approval.');
      setIsDepositModalOpen(false);
      depositForm.resetFields();
      loadData();
    } catch (e) {
      message.error('Failed to submit deposit request');
    }
  };

  const columns = [
    {
      title: 'LIQUIDITY REFERENCE',
      key: 'ref',
      width: 280,
      render: (_, r) => (
        <Space size={14}>
          <div style={{ width: 40, height: 40, background: 'var(--fk-bg)', border: '1px solid var(--fk-border)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Banknote size={18} color="var(--fk-primary)" />
          </div>
          <div>
            <Text strong style={{ fontSize: 13, color: 'var(--fk-text-main)' }}>{r.agentReference || 'Float Top-up'}</Text>
            <div style={{ fontSize: 10, color: 'var(--fk-text-sub)', fontWeight: 600 }}>INITIATED: {dayjs(r.createdAt).format('MMM DD, HH:mm')}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'SETTLEMENT AMOUNT',
      key: 'amount',
      align: 'right',
      render: (_, r) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--fk-text-main)' }}>{fmtUSD(r.amount)}</div>
          <Text style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-sub)', textTransform: 'uppercase' }}>USD Equivalent</Text>
        </div>
      )
    },
    {
      title: 'BANKING PROOF',
      dataIndex: 'bankTxnId',
      render: (v) => (
        <Space size={6}>
          <Hash size={12} color="var(--fk-text-sub)" />
          <Text style={{ fontSize: 11, color: 'var(--fk-text-main)', fontFamily: 'var(--fk-font-mono)', fontWeight: 600 }}>{v || 'WAITING...'}</Text>
        </Space>
      )
    },
    {
      title: 'AUDIT STATE',
      dataIndex: 'status',
      align: 'center',
      render: (v) => {
        const config = {
          PENDING:  { color: 'warning', label: 'PENDING AUDIT' },
          APPROVED: { color: 'success', label: 'SETTLED' },
          REJECTED: { color: 'error', label: 'REJECTED' },
        };
        const c = config[v] || config.PENDING;
        return <Tag color={c.color} style={{ borderRadius: 6, fontWeight: 800, padding: '2px 10px', border: 'none', fontSize: 10 }}>{c.label}</Tag>;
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

  const totalSettled = data.reduce((acc, curr) => acc + (curr.status === 'APPROVED' ? curr.amount : 0), 0);
  const pendingCount = data.filter(d => d.status === 'PENDING').length;

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }} className="fade-in">
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div>
          <h2 className="fk-page-title" style={{ margin: 0 }}>Float Management</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Request liquidity top-ups and monitor bank settlement status</div>
        </div>
        <Button 
          type="primary" 
          icon={<PlusCircle size={16} />} 
          onClick={() => setIsDepositModalOpen(true)}
          style={{ height: 42, borderRadius: 10, background: 'var(--fk-text-main)', border: 'none', padding: '0 24px', fontWeight: 700, fontSize: 13 }}
        >
          Top-up Float Limit
        </Button>
      </div>

      {/* KPI Insight Bar */}
      <Row gutter={[20, 20]}>
        {[
          { label: 'Total Deployed', value: fmtUSD(totalSettled), icon: Wallet, color: 'var(--fk-primary)', bg: 'var(--fk-primary-bg)' },
          { label: 'Pending Audit',  value: pendingCount, icon: Clock, color: 'var(--fk-warning)', bg: 'rgba(245, 158, 11, 0.1)' },
          { label: 'Network Health', value: '100%', icon: Activity, color: 'var(--fk-info)', bg: 'rgba(59, 130, 246, 0.1)' },
          { label: 'Settlement Sync', value: 'Active', icon: RefreshCw, color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)' },
        ].map((s, i) => (
          <Col span={6} key={i}>
            <div className="fk-card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                 <div style={{ width: 32, height: 32, borderRadius: 8, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <s.icon size={16} color={s.color} />
                 </div>
                 <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-text-sub)', letterSpacing: '0.5px' }}>{s.label.toUpperCase()}</span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--fk-text-main)', lineHeight: 1 }}>{s.value}</div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Main Table Console */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Banknote size={16} color="var(--fk-primary)" />
              <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--fk-text-main)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Settlement Journal</span>
           </div>
           <Space>
              <Button size="small" type="text" icon={<Filter size={14} />} style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-sub)' }}>Refine</Button>
              <Divider type="vertical" />
              <Button size="small" type="text" icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />} onClick={loadData} style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-primary)' }}>Sync</Button>
           </Space>
        </div>
        <Table 
          columns={columns} 
          dataSource={data} 
          loading={loading} 
          rowKey="id"
          pagination={{ pageSize: 10, position: ['bottomRight'] }}
          className="fk-table-refined"
          size="middle"
          onRow={(record) => ({
            onClick: () => openDetailModal(record),
            style: { cursor: 'pointer' }
          })}
        />
      </div>

      {/* Modal Upgraded */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={18} color="var(--fk-primary)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Request Float Top-up</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>Provision liquidity for your terminal node</div>
            </div>
          </div>
        }
        open={isDepositModalOpen}
        onCancel={() => setIsDepositModalOpen(false)}
        onOk={() => depositForm.submit()}
        okText="Initialize Request"
        width={480}
        centered
        okButtonProps={{ style: { background: 'var(--fk-text-main)', border: 'none', height: 40, borderRadius: 8, fontWeight: 700 } }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8, fontWeight: 600 } }}
        forceRender
      >
        <Form form={depositForm} layout="vertical" onFinish={handleDepositSubmit} style={{ marginTop: 20 }}>
          <Form.Item name="amount" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>DEPOSIT AMOUNT (BDT)</span>} rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%', height: 44, borderRadius: 10, fontSize: 16 }} prefix={<span style={{ color: 'var(--fk-text-sub)' }}>৳</span>} placeholder="1,000,000.00" />
          </Form.Item>
          <Form.Item name="currency" hidden initialValue="BDT"><Input /></Form.Item>
          <Form.Item name="paymentMethod" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>SETTLEMENT RAIL</span>} initialValue="CRYPTO_USDT">
            <Select size="large" style={{ height: 44 }} options={[
              { label: 'USDT (TRC-20)', value: 'CRYPTO_USDT' },
              { label: 'USDC (ERC-20)', value: 'CRYPTO_USDC' },
              { label: 'Local Bank Wire', value: 'BANK_WIRE' }
            ]} />
          </Form.Item>
          <Form.Item name="referenceId" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>BANK REFERENCE / TXHASH</span>} rules={[{ required: true }]}>
            <Input size="large" style={{ height: 44, borderRadius: 10, fontFamily: 'var(--fk-font-mono)' }} placeholder="Enter proof of transaction" />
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
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Top-up Details</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>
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
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Audit Status</span>
                      <Tag color={selectedTxn.status === 'APPROVED' ? 'success' : (selectedTxn.status === 'PENDING' ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 800, padding: '4px 10px', border: 'none' }}>
                        {(selectedTxn.status || 'UNKNOWN').toUpperCase()}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--fk-text-primary)', letterSpacing: '-1px' }}>
                            {fmtUSD(selectedTxn.amount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Liquidity Injection (USD)</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--fk-text-muted)' }}>
                            {selectedTxn.paymentMethod}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Settlement Rail</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Banking Proof / TXHASH</div>
                   <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)', fontFamily: 'var(--fk-font-mono)' }}>{selectedTxn.bankTxnId || 'WAITING FOR SETTLEMENT'}</div>
                </div>
              </Col>

              <Col span={24}><Divider style={{ margin: '8px 0' }} /></Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px dashed var(--fk-border)' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Timeline</div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Clock size={14} color="#94a3b8" />
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>
                           {dayjs(selectedTxn.createdAt).format('MMM D, YYYY HH:mm:ss')}
                        </span>
                      </div>
                      {selectedTxn.status === 'APPROVED' && (
                        <Tag style={{ borderRadius: 4, fontSize: 9, fontWeight: 800, background: 'var(--fk-success-soft)', color: '#166534', border: 'none' }}>
                           FUNDS DEPLOYED
                        </Tag>
                      )}
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={14} color="#10b981" />
                      <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>Audited by Platform Admin</span>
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
