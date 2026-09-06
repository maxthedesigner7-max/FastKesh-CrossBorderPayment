import React, { useState, useEffect, useCallback } from 'react';
import { 
  Table, Tag, Space, Typography, Badge, Drawer, Descriptions, Button, 
  Row, Col, Input, Divider, Modal, Form, message 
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
  ArrowUpRight,
  ShieldAlert,
  TrendingUp,
  DollarSign
} from 'lucide-react';
import { getTransactions } from '../api';
import { fmtUSD, fmtBDT, usdToBdt, fmt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

const STATE_CONFIG = {
  COMPLETED: { color: 'success', label: 'SETTLED', bg: 'var(--fk-success-soft)' },
  VERIFIED:  { color: 'processing', label: 'VERIFIED', bg: '#eff6ff' },
  ASSIGNED:  { color: 'warning', label: 'IN PROGRESS', bg: '#fffbeb' },
  INIT:      { color: 'default', label: 'INITIATED', bg: 'var(--fk-surface-2)' },
  EXPIRED:   { color: 'error', label: 'EXPIRED', bg: '#fef2f2' },
  DISPUTED:  { color: 'orange', label: 'DISPUTED', bg: '#fff7ed' },
};

export default function Deposits() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [detail, setDetail] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { 
      const res = await getTransactions(); 
      // Filter for deposits (transactions where merchant receives funds)
      const deposits = res.filter(t => t.state === 'COMPLETED' || t.state === 'VERIFIED');
      setData(deposits); 
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = data.filter(t => {
    const matchesFilter = filter === 'ALL' || t.state === filter;
    const matchesSearch = !searchTerm || t.externalId?.toLowerCase().includes(searchTerm.toLowerCase()) || t.id?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const stats = {
    total: data.length,
    volume: data.reduce((s, t) => s + parseFloat(t.usdAmount || 0), 0),
    completed: data.filter(t => t.state === 'COMPLETED').length,
    pending: data.filter(t => t.state === 'VERIFIED').length
  };

  const columns = [
    {
      title: 'DEPOSIT REFERENCE',
      key: 'id',
      width: 280,
      render: (_, r) => (
        <Space size={14}>
          <div style={{ width: 36, height: 36, background: 'var(--fk-bg)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
            <TrendingUp size={16} color="var(--fk-primary)" />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-main)', letterSpacing: '0.2px', fontFamily: 'var(--fk-font-mono)' }}>{r.externalId}</div>
            <div style={{ fontSize: 9, color: 'var(--fk-text-sub)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', marginTop: 2 }}>NODE_ID: {r.id?.substring(0, 8)}</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'USD RECEIVED',
      dataIndex: 'usdAmount',
      align: 'right',
      render: (v, record) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 15, fontWeight: 900, color: '#22c55e', letterSpacing: '-0.5px' }}>${fmt(v)}</div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ ৳{parseFloat(record.localAmount || 0).toLocaleString()} BDT</div>
        </div>
      ),
    },
    {
      title: 'LOCAL EQUIVALENT',
      key: 'payout',
      render: (_, r) => (
        <Space size={12}>
          <Tag color="default" style={{ border: 'none', borderRadius: 4, fontSize: 9, fontWeight: 900, background: 'var(--fk-surface-2)', color: 'var(--fk-text-secondary)' }}>{r.targetCurrency}</Tag>
          <ArrowDownLeft size={12} color="#22c55e" strokeWidth={3} />
          <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--fk-text-main)' }}>{fmt(r.localAmount)}</div>
        </Space>
      ),
    },
    {
      title: 'STATUS',
      dataIndex: 'state',
      align: 'center',
      render: (v) => {
        const c = STATE_CONFIG[v] || STATE_CONFIG.INIT;
        return (
          <Tag color={c.color} style={{ borderRadius: 6, fontWeight: 900, padding: '2px 12px', fontSize: 9, border: 'none', letterSpacing: '0.5px' }}>
            {c.label}
          </Tag>
        );
      },
    },
    {
      title: 'RECEIVED AT',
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
          <h2 className="fk-page-title" style={{ margin: 0 }}>Deposit Ledger</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Incoming payment transactions and settlement records</div>
        </div>
        <Space size={16}>
           <Button 
             icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />} 
             onClick={load}
             style={{ borderRadius: 12, fontWeight: 800, fontSize: 12, height: 44, border: '1px solid var(--fk-border)', textTransform: 'uppercase', letterSpacing: '0.5px' }}
           >
             SYNC_STREAM
           </Button>
           <Button 
             type="primary" 
             icon={<ArrowUpRight size={16} />} 
             style={{ background: 'var(--fk-text-main)', borderColor: 'var(--fk-text-main)', borderRadius: 12, height: 44, fontWeight: 900, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.5px', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)' }}
           >
             EXPORT_LEDGER
           </Button>
        </Space>
      </div>

      {/* Insight Bar */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        {[
          { label: 'TOTAL RECEIVED', value: fmtUSD(stats.volume), icon: DollarSign, color: '#22c55e', sub: `≈ ${fmtBDT(usdToBdt(stats.volume))}` },
          { label: 'DEPOSIT COUNT', value: stats.total, icon: Activity, color: 'var(--fk-info)', sub: 'Successful transactions' },
          { label: 'SETTLED', value: stats.completed, icon: ShieldCheck, color: '#22c55e', sub: 'Completed deposits' },
          { label: 'PENDING', value: stats.pending, icon: Clock, color: 'var(--fk-warning)', sub: 'In verification' },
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

      {/* Main Stream Console */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '0 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              ['ALL', 'ALL_ACTIVITY'], 
              ['COMPLETED', 'SETTLED'], 
              ['VERIFIED', 'IN_PROGRESS'], 
              ['EXPIRED', 'EXPIRED']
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
              placeholder="SEARCH_DEPOSITS..." 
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
              <TrendingUp size={22} color="#22c55e" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>Deposit Record</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Incoming payment transaction</div>
            </div>
          </div>
        }
      >
        {detail && (
          <Space direction="vertical" size={32} style={{ width: '100%' }}>
            <div style={{ padding: '32px', background: 'rgba(34, 197, 94, 0.05)', borderRadius: 20, border: '1px solid rgba(34, 197, 94, 0.2)', textAlign: 'center' }}>
              <Text style={{ fontSize: 10, fontWeight: 900, color: '#22c55e', textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', marginBottom: 12 }}>Amount Received</Text>
              <div style={{ fontSize: 36, fontWeight: 900, color: '#22c55e', letterSpacing: '-1.5px' }}>${fmt(detail.usdAmount)}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fk-text-muted)', marginTop: 4 }}>
                ≈ ৳{parseFloat(detail.localAmount || 0).toLocaleString()} BDT
              </div>
              <Tag color={STATE_CONFIG[detail.state]?.color} style={{ marginTop: 20, padding: '4px 16px', borderRadius: 20, fontWeight: 900, border: 'none', fontSize: 10, letterSpacing: '0.5px' }}>
                {STATE_CONFIG[detail.state]?.label}
              </Tag>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Transaction Details</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 700, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 600, fontSize: 12, fontFamily: 'var(--fk-font-mono)' } }}>
                <Descriptions.Item label="REFERENCE_ID">{detail.externalId}</Descriptions.Item>
                <Descriptions.Item label="GLOBAL_TRACE_ID">{detail.id}</Descriptions.Item>
              </Descriptions>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Payment Details</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 800, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 700, fontSize: 13 } }}>
                <Descriptions.Item label="FX_RATE">{parseFloat(detail.fxRate || 0).toFixed(6)}</Descriptions.Item>
                <Descriptions.Item label="LOCAL_AMOUNT"><span style={{ color: 'var(--fk-primary)', fontWeight: 900 }}>{fmt(detail.localAmount)} {detail.targetCurrency}</span></Descriptions.Item>
              </Descriptions>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Timestamp</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 800, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 600, fontSize: 12 } }}>
                <Descriptions.Item label="RECEIVED_AT">{dayjs(detail.createdAt).format('MMMM DD, YYYY · HH:mm:ss')}</Descriptions.Item>
                <Descriptions.Item label="COMPLETED_AT">{detail.completedAt ? dayjs(detail.completedAt).format('MMMM DD, YYYY · HH:mm:ss') : 'IN_PROCESS'}</Descriptions.Item>
              </Descriptions>
            </div>
          </Space>
        )}
      </Drawer>
    </div>
  );
}
