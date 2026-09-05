import React, { useState, useEffect, useCallback } from 'react';
import { 
  Table, Tag, Space, Typography, Badge, Drawer, Descriptions, Button, 
  Row, Col, Input, InputNumber, Divider, Modal, Form , App
} from 'antd';
import { 
  ArrowDownLeft, 
  Activity,
  Eye,
  Hash,
  Clock,
  ShieldCheck,
  CreditCard,
  Globe,
  Search,
  Filter,
  RefreshCw,
  ChevronRight,
  Wallet,
  Shield,
  ArrowDownRight,
  ShieldAlert,
  TrendingUp,
  DollarSign,
  Download,
  Calendar,
  Send
} from 'lucide-react';
import { getMerchantSettlements, requestWithdrawal } from '../api';
import { fmtUSD, fmtBDT, usdToBdt, fmt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

const STATE_CONFIG = {
  COMPLETED: { color: 'success', label: 'PAID', bg: '#f0fdf4' },
  APPROVED: { color: 'processing', label: 'PROCESSING', bg: '#eff6ff' },
  PENDING: { color: 'warning', label: 'PENDING', bg: '#fffbeb' },
  REJECTED: { color: 'error', label: 'REJECTED', bg: '#fef2f2' },
};

export default function Settlements() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [detail, setDetail] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const [payoutMethod, setPayoutMethod] = useState('BANK');
  const { message: msg } = App.useApp();

  const load = useCallback(async () => {
    setLoading(true);
    try { 
      const res = await getMerchantSettlements(); 
      setData(res); 
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = data.filter(t => {
    const matchesFilter = filter === 'ALL' || t.status === filter;
    const matchesSearch = !searchTerm || t.id?.toLowerCase().includes(searchTerm.toLowerCase()) || t.reference?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const stats = {
    total: data.length,
    volume: data.reduce((s, t) => s + parseFloat(t.amount || 0), 0),
    completed: data.filter(t => t.status === 'COMPLETED').length,
    pending: data.filter(t => t.status === 'PENDING' || t.status === 'APPROVED').length
  };

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      await requestWithdrawal(values);
      msg.success('Settlement request submitted successfully');
      setIsModalOpen(false);
      form.resetFields();
      load();
    } catch (e) {
      msg.error(e.message || 'Failed to submit settlement request');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: 'SETTLEMENT REFERENCE',
      key: 'id',
      width: 280,
      render: (_, r) => (
        <Space size={14}>
          <div style={{ width: 36, height: 36, background: 'var(--fk-bg)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
            <Wallet size={16} color="#22c55e" />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-main)', letterSpacing: '0.2px', fontFamily: 'var(--fk-font-mono)' }}>{r.id?.substring(0, 12).toUpperCase()}</div>
            <div style={{ fontSize: 9, color: 'var(--fk-text-sub)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', marginTop: 2 }}>SETTLEMENT_ID: {r.id?.substring(0, 8)}</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'EARNINGS PAID',
      dataIndex: 'amountUsd',
      align: 'right',
      render: (v) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 15, fontWeight: 900, color: '#22c55e', letterSpacing: '-0.5px' }}>{fmtUSD(v)}</div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtBDT(usdToBdt(v))}</div>
        </div>
      ),
    },
    {
      title: 'PAYMENT METHOD',
      key: 'method',
      render: (_, r) => (
        <Space size={12}>
          <Tag color="default" style={{ border: 'none', borderRadius: 4, fontSize: 9, fontWeight: 900, background: '#f1f5f9', color: 'var(--fk-text-secondary)' }}>{r.currency || 'USD'}</Tag>
          <ArrowDownLeft size={12} color="#22c55e" strokeWidth={3} />
          <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--fk-text-main)' }}>{r.destinationBank || 'BANK_TRANSFER'}</div>
        </Space>
      ),
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      align: 'center',
      render: (v) => {
        const c = STATE_CONFIG[v] || STATE_CONFIG.PENDING;
        return (
          <Tag color={c.color} style={{ borderRadius: 6, fontWeight: 900, padding: '2px 12px', fontSize: 9, border: 'none', letterSpacing: '0.5px' }}>
            {c.label}
          </Tag>
        );
      },
    },
    {
      title: 'SETTLEMENT DATE',
      dataIndex: 'createdAt',
      render: (v) => (
        <div style={{ fontSize: 12, color: 'var(--fk-text-sub)', fontWeight: 600 }}>
          {dayjs(v).format('MMM DD, YYYY')}
          <div style={{ fontSize: 10, color: '#cbd5e1', fontWeight: 800, letterSpacing: '0.5px', marginTop: 2 }}>{dayjs(v).format('HH:mm:ss')} UTC</div>
        </div>
      ),
    },
    {
      title: '',
      key: 'action',
      align: 'right',
      render: (_, r) => <Button type="text" icon={<ChevronRight size={18} color="#cbd5e1" />} onClick={() => setDetail(r)} style={{ borderRadius: 8 }} />,
    },
  ];

  return (
    <div className="fade-in" style={{ paddingBottom: 40 }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h2 className="fk-page-title" style={{ margin: 0 }}>Merchant Settlements</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Admin payments for your earned commissions and revenue</div>
        </div>
        <Space size={16}>
           <Button 
             icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />} 
             onClick={load}
             style={{ borderRadius: 12, fontWeight: 800, fontSize: 12, height: 44, border: '1px solid var(--fk-border)', textTransform: 'uppercase', letterSpacing: '0.5px' }}
           >
             SYNC_SETTLEMENTS
           </Button>
           <Button 
             type="primary" 
             icon={<Send size={16} />}
             onClick={() => setIsModalOpen(true)}
             style={{ background: '#22c55e', borderColor: '#22c55e', borderRadius: 12, height: 44, fontWeight: 900, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.5px', boxShadow: '0 8px 24px rgba(34, 197, 94, 0.12)' }}
           >
             REQUEST SETTLEMENT
           </Button>
           <Button 
             type="primary" 
             icon={<Download size={16} />} 
             style={{ background: 'var(--fk-text-main)', borderColor: 'var(--fk-text-main)', borderRadius: 12, height: 44, fontWeight: 900, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.5px', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)' }}
           >
             EXPORT_REPORT
           </Button>
        </Space>
      </div>

      {/* Insight Bar */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        {[
          { label: 'TOTAL EARNINGS', value: fmtUSD(stats.volume), icon: DollarSign, color: '#22c55e', sub: `≈ ${fmtBDT(usdToBdt(stats.volume))}` },
          { label: 'SETTLEMENT COUNT', value: stats.total, icon: Calendar, color: '#3b82f6', sub: 'Payment transactions' },
          { label: 'PAID', value: stats.completed, icon: ShieldCheck, color: '#22c55e', sub: 'Completed settlements' },
          { label: 'PENDING', value: stats.pending, icon: Clock, color: '#f59e0b', sub: 'Processing payments' },
        ].map((s, i) => (
          <Col span={6} key={i}>
            <div className="fk-card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: 16, height: '100%' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--fk-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
                <s.icon size={20} color={s.color} />
              </div>
              <div>
                <div style={{ fontSize: 9, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>{s.value}</div>
                <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 600, marginTop: 2 }}>{s.sub}</div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Main Settlement Console */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '0 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              ['ALL', 'ALL_PAYMENTS'], 
              ['COMPLETED', 'PAID'], 
              ['PENDING', 'PROCESSING'], 
              ['REJECTED', 'REJECTED']
            ].map(([key, label]) => (
              <button key={key} onClick={() => setFilter(key)} style={{
                padding: '20px 16px', border: 'none', background: 'none', cursor: 'pointer',
                fontSize: 11, fontWeight: filter === key ? 900 : 700,
                color: filter === key ? 'var(--fk-primary)' : '#94a3b8',
                borderBottom: filter === key ? '2px solid var(--fk-primary)' : '2px solid transparent',
                transition: 'all 0.2s',
                letterSpacing: '1px',
                textTransform: 'uppercase'
              }}>
                {label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#fff', padding: '6px 16px', borderRadius: 10, border: '1px solid var(--fk-border)' }}>
            <Search size={14} color="#94a3b8" />
            <Input 
              placeholder="SEARCH_SETTLEMENTS..." 
              variant="borderless"
              onChange={e => setSearchTerm(e.target.value)}
              style={{ width: 180, fontSize: 12, fontWeight: 600, padding: 0 }}
            />
          </div>
        </div>
        <Table 
          columns={columns} 
          dataSource={filtered} 
          loading={loading} 
          rowKey="id"
          pagination={{ pageSize: 12, showSizeChanger: false, position: ['bottomRight'] }}
          size="middle"
          className="fk-table-refined"
        />
      </div>

      {/* Detail Drawer */}
      <Drawer
        width={540}
        open={!!detail}
        onClose={() => setDetail(null)}
        styles={{ 
          header: { borderBottom: '1px solid var(--fk-border)', padding: '24px 32px' },
          body: { padding: '32px' }
        }}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(34, 197, 94, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={22} color="#22c55e" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>Settlement Record</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Admin payment to merchant</div>
            </div>
          </div>
        }
      >
        {detail && (
          <Space direction="vertical" size={32} style={{ width: '100%' }}>
            <div style={{ padding: '32px', background: 'rgba(34, 197, 94, 0.05)', borderRadius: 20, border: '1px solid rgba(34, 197, 94, 0.2)', textAlign: 'center' }}>
              <Text style={{ fontSize: 10, fontWeight: 900, color: '#22c55e', textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', marginBottom: 12 }}>Earnings Paid</Text>
              <div style={{ fontSize: 36, fontWeight: 900, color: '#22c55e', letterSpacing: '-1.5px' }}>${fmt(detail.amountUsd)}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fk-text-muted)', marginTop: 4 }}>
                ≈ {fmtBDT(usdToBdt(detail.amountUsd))}
              </div>
              <Tag color={STATE_CONFIG[detail.status]?.color} style={{ marginTop: 20, padding: '4px 16px', borderRadius: 20, fontWeight: 900, border: 'none', fontSize: 10, letterSpacing: '0.5px' }}>
                {STATE_CONFIG[detail.status]?.label}
              </Tag>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Settlement Details</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 700, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 600, fontSize: 12, fontFamily: 'var(--fk-font-mono)' } }}>
                <Descriptions.Item label="SETTLEMENT_ID">{detail.id}</Descriptions.Item>
              </Descriptions>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Payment Details</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 800, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 700, fontSize: 13 } }}>
                <Descriptions.Item label="DESTINATION_BANK"><span style={{ color: 'var(--fk-primary)', fontWeight: 900 }}>{detail.destinationBank}</span></Descriptions.Item>
                <Descriptions.Item label="ACCOUNT">{detail.destinationAccount}</Descriptions.Item>
                <Descriptions.Item label="CURRENCY">{detail.currency || 'USD'}</Descriptions.Item>
              </Descriptions>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Timestamp</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 800, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 600, fontSize: 12 } }}>
                <Descriptions.Item label="INITIATED">{dayjs(detail.createdAt).format('MMMM DD, YYYY · HH:mm:ss')}</Descriptions.Item>
                <Descriptions.Item label="COMPLETED">{detail.completedAt ? dayjs(detail.completedAt).format('MMMM DD, YYYY · HH:mm:ss') : 'IN_PROCESS'}</Descriptions.Item>
              </Descriptions>
            </div>
          </Space>
        )}
      </Drawer>

      {/* Request Settlement Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(34, 197, 94, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               <Wallet size={20} color="#22c55e" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--fk-text-primary)', letterSpacing: '-0.5px' }}>Request Settlement</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Withdraw funds to your registered business account</div>
            </div>
          </div>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnHidden
        centered
        width={480}
        styles={{ body: { padding: '32px' } }}
        forceRender
      >
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, background: '#f1f5f9', padding: 4, borderRadius: 12 }}>
          {['BANK', 'CRYPTO'].map(m => (
            <button
              key={m}
              onClick={() => {
                setPayoutMethod(m);
                form.resetFields(['bankName', 'accountName', 'accountNumber']);
              }}
              style={{
                flex: 1, padding: '10px', border: 'none', borderRadius: 10,
                fontSize: 11, fontWeight: 900, cursor: 'pointer',
                background: payoutMethod === m ? '#fff' : 'transparent',
                color: payoutMethod === m ? 'var(--fk-text-main)' : '#94a3b8',
                boxShadow: payoutMethod === m ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
                transition: 'all 0.2s', letterSpacing: '0.5px'
              }}
            >
              {m === 'BANK' ? 'BANK TRANSFER' : 'CRYPTO PAYOUT'}
            </button>
          ))}
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          style={{ marginTop: 8 }}
          requiredMark={false}
        >
          <div style={{ padding: '20px', background: 'var(--fk-surface-2)', borderRadius: 16, border: '1px solid var(--fk-border)', marginBottom: 24 }}>
             <Form.Item
               name="amount"
               label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>SETTLEMENT_AMOUNT (USD)</span>}
               rules={[{ required: true , App: 'Please enter the amount' }]}
               style={{ marginBottom: 0 }}
             >
               <InputNumber
                 style={{ width: '100%', height: 48, borderRadius: 12, fontSize: 18, fontWeight: 900 }}
                 size="large"
                 prefix={<span style={{ color: 'var(--fk-text-muted)', fontWeight: 900, marginRight: 8 }}>$</span>}
                 min={1}
                 placeholder="0.00"
               />
             </Form.Item>
          </div>
          
          {payoutMethod === 'BANK' ? (
            <>
              <Form.Item
                name="bankName"
                label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>DESTINATION_BANK</span>}
                rules={[{ required: true , App: 'Required' }]}
                style={{ marginBottom: 20 }}
              >
                <Input size="large" placeholder="e.g. JPMorgan Chase" style={{ borderRadius: 12, height: 44, fontWeight: 600 }} />
              </Form.Item>

              <Form.Item
                name="accountName"
                label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>BENEFICIARY_NAME</span>}
                rules={[{ required: true , App: 'Required' }]}
                style={{ marginBottom: 20 }}
              >
                <Input size="large" placeholder="Registered Business Name" style={{ borderRadius: 12, height: 44, fontWeight: 600 }} />
              </Form.Item>

              <Form.Item
                name="accountNumber"
                label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>ACCOUNT_NUMBER / IBAN</span>}
                rules={[{ required: true , App: 'Required' }]}
                style={{ marginBottom: 0 }}
              >
                <Input size="large" placeholder="Account Number" style={{ borderRadius: 12, height: 44, fontWeight: 600, fontFamily: 'var(--fk-font-mono)' }} />
              </Form.Item>
            </>
          ) : (
            <>
              <Form.Item
                name="bankName"
                label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>CRYPTO_ASSET</span>}
                rules={[{ required: true , App: 'Required' }]}
                style={{ marginBottom: 20 }}
              >
                <Input placeholder="e.g. USDT" style={{ borderRadius: 12, height: 44, fontWeight: 700 }} />
              </Form.Item>

              <Form.Item
                name="accountName"
                label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>NETWORK</span>}
                rules={[{ required: true , App: 'Required' }]}
                style={{ marginBottom: 20 }}
              >
                <Input placeholder="e.g. TRC20" style={{ borderRadius: 12, height: 44, fontWeight: 700 }} />
              </Form.Item>

              <Form.Item
                name="accountNumber"
                label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>WALLET_ADDRESS</span>}
                rules={[{ required: true , App: 'Required' }]}
                style={{ marginBottom: 0 }}
              >
                <Input.TextArea rows={2} placeholder="Paste wallet address here..." style={{ borderRadius: 12, fontWeight: 600, fontFamily: 'var(--fk-font-mono)' }} />
              </Form.Item>
            </>
          )}

          <Button 
            type="primary" 
            htmlType="submit" 
            loading={submitting} 
            block 
            style={{ marginTop: 32, height: 52, borderRadius: 12, background: '#22c55e', border: 'none', fontWeight: 900, fontSize: 14, textTransform: 'uppercase', letterSpacing: '1px', boxShadow: '0 8px 24px rgba(34, 197, 94, 0.15)' }}
          >
            Submit Settlement Request
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
