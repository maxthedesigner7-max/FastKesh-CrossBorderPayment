import React, { useState } from 'react';
import { Row, Col, Table, Tag, Avatar, Button, Space, Badge, Empty } from 'antd';
import { TrendingUp, Users, Wallet, Activity, RefreshCw, ArrowRight } from 'lucide-react';
import {
  AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer
} from 'recharts';
import { fmt, fmtUSD, fmtBDT, bdtToUsd, usdToBdt, fmtCount } from '@fastkesh/shared/utils.js';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import OpsHealthPanel from '../components/OpsHealthPanel';

/* ── Helpers ──────────────────────────────────────────── */
const fmtNum = fmtCount;

const timeAgo = (iso) => {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

/* ── Custom Tooltips ──────────────────────────────────── */
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#fff', border: '1px solid var(--fk-border-light)', borderRadius: 8, padding: '10px 14px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
      <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', marginBottom: 6 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ fontSize: 12.5, fontWeight: 600, color: p.color, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: p.color || p.payload.fill, display: 'inline-block' }} />
          {p.name}: {p.name === 'Count' ? fmtNum(p.value) : `৳${fmtNum(p.value)}`}
        </div>
      ))}
    </div>
  );
};

/* ══════════════════════════════════════════════════════
   MAIN DASHBOARD
══════════════════════════════════════════════════════ */
export default function AdminDashboard({ data, loading, onRefresh }) {
  const [refreshing, setRefreshing] = useState(false);
  const stats = data?.error ? null : data;

  /* Map the real API payload into chart/table shapes */
  const chartData = (stats?.volumeTrends || []).map(v => ({
    date:   v.date?.split('-').slice(1).join('/') ?? v.date,
    volume: parseFloat(v.value) || 0,
  }));

  const recentTxns = (stats?.recentTransactions || []).slice(0, 5);

  /* ── Columns ── */
  const txnCols = [
    {
      title: 'Merchant',
      dataIndex: 'merchantName',
      render: (m) => (
        <Space size={8}>
          <Avatar size={24} src={avatarDataUri(m)} style={{ borderRadius: 6 }} />
          <span style={{ fontSize: 12.5, fontWeight: 500 }}>{m || '—'}</span>
        </Space>
      ),
    },
    {
      title: 'Local (BDT)',
      dataIndex: 'bdtAmount',
      align: 'right',
      render: (v) => <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--fk-primary)' }}>৳{fmt(v)}</span>,
    },
    {
      title: 'Settlement (USDT)',
      dataIndex: 'usdAmount',
      align: 'right',
      render: (v) => <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--fk-text-muted)' }}>${fmt(v)}</span>,
    },
    {
      title: 'Status',
      dataIndex: 'state',
      render: (s) => {
        const map = {
          COMPLETED:  { color: 'success',   label: 'Completed'  },
          PENDING:    { color: 'processing', label: 'Pending'    },
          FAILED:     { color: 'error',      label: 'Failed'     },
          PROCESSING: { color: 'warning',    label: 'Processing' },
        };
        const cfg = map[s] || { color: 'default', label: s };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: 'Time',
      dataIndex: 'createdAt',
      render: (t) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{timeAgo(t)}</span>,
    },
    {
      title: '',
      key: 'action',
      align: 'right',
      render: () => <Button type="text" size="small" icon={<ArrowRight size={14} color="#94a3b8" />} />
    }
  ];

  const handleRefresh = () => {
    setRefreshing(true);
    if (onRefresh) onRefresh();
    setTimeout(() => setRefreshing(false), 800);
  };

  return (
    <div className="fade-in">
      {/* ══ SECTION 1 — Page Header ══ */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--fk-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
              Command Center
            </h1>
            <Badge status="success" text={<span style={{ fontSize: 11, color: 'var(--fk-success)', fontWeight: 500 }}>Live Updates</span>} />
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--fk-text-muted)', margin: 0 }}>
            Overview of platform activity and key performance indicators.
          </p>
        </div>
        <Button
          icon={<RefreshCw size={13} style={{ marginRight: 4 }} />}
          size="small"
          style={{ fontSize: 12, fontWeight: 600, borderRadius: 8, borderColor: 'var(--fk-border)', color: 'var(--fk-text-muted)' }}
          onClick={handleRefresh}
          loading={refreshing}
        >
          Refresh Data
        </Button>
      </div>

      {/* ══ SECTION 2 — KPI Row ══ */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {[
          { label: 'Net Profit Balance',   icon: Wallet,     color: 'var(--fk-success)', bg: 'var(--fk-success-soft)',
            main: `$${fmt(stats?.platformBalanceUsd)}`, sub: fmtBDT(usdToBdt(stats?.platformBalanceUsd)) },
          { label: 'Gross Volume (7D)',    icon: TrendingUp, color: 'var(--fk-info)', bg: 'rgba(59,130,246,0.1)',
            main: `৳${fmtNum(stats?.grossVolume7d_bdt)}`, sub: fmtUSD(bdtToUsd(stats?.grossVolume7d_bdt)) },
          { label: 'Partner Commissions (7D)', icon: Users,  color: '#6366f1', bg: 'rgba(99,102,241,0.1)',
            main: `$${fmt(stats?.partnerCommissions7d)}`, sub: fmtBDT(usdToBdt(stats?.partnerCommissions7d)) },
          { label: 'Net Revenue (7D)',     icon: Activity,   color: 'var(--fk-warning)', bg: 'rgba(245,158,11,0.1)',
            main: `$${fmt(stats?.netRevenue7d)}`, sub: fmtBDT(usdToBdt(stats?.netRevenue7d)) },
        ].map(k => (
          <Col span={6} key={k.label}>
            <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>{k.label}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{k.main}</span>
                  <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {k.sub}</span>
                </div>
              </div>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: k.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <k.icon size={20} color={k.color} />
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* ══ SECTION 2.5 — Ops health (confirmation engine + settlement pipeline) ══ */}
      <OpsHealthPanel />

      {/* ══ SECTION 3 — Volume Trend ══ */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col span={24}>
          <div className="fk-card" style={{ height: '100%' }}>
            <div className="fk-card-header">
              <div>
                <div className="fk-card-title" style={{ fontSize: 13 }}>Settlement Volume Trends</div>
                <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', marginTop: 2 }}>Daily transaction volume over the last 7 days</div>
              </div>
            </div>
            <div className="fk-card-body" style={{ paddingTop: 10 }}>
              {chartData.length > 0 ? (
                <div style={{ height: 200, minHeight: 200 }}>
                  <ResponsiveContainer width="100%" height="100%" debounce={100} minWidth={0} minHeight={0}>
                    <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradVol" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--fk-info)" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="var(--fk-info)" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--fk-surface-2)" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} dy={5} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={v => `৳${v/1000}k`} />
                      <RTooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="volume" stroke="var(--fk-info)" strokeWidth={2.5} fill="url(#gradVol)" activeDot={{ r: 4, fill: 'var(--fk-info)', stroke: '#fff', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Empty description={<span style={{ fontSize: 11 }}>No volume data</span>} image={Empty.PRESENTED_IMAGE_SIMPLE} />
                </div>
              )}
            </div>
          </div>
        </Col>
      </Row>

      {/* ══ SECTION 4 — Data Tables ══ */}
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <div className="fk-card">
            <div className="fk-card-header">
              <div className="fk-card-title">Recent Transactions</div>
              <Button type="link" size="small" style={{ fontSize: 12 }}>View All</Button>
            </div>
            <Table
              dataSource={recentTxns}
              columns={txnCols}
              pagination={false}
              size="small"
              rowKey="id"
              locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
            />
          </div>
        </Col>
      </Row>
    </div>
  );
}
