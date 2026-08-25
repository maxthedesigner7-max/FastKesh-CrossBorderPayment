import React, { useState } from 'react';
import { Row, Col, Table, Tag, Avatar, Button, Space, Badge, Empty, Progress, Card } from 'antd';
import {
  TrendingUp, Users, Wallet, Activity,
  ArrowUpRight, ArrowDownRight, RefreshCw, ExternalLink,
  CheckCircle2, AlertCircle, Zap, BarChart3, Clock,
  ArrowRight, MoreHorizontal
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { fmt, fmtUSD, fmtBDT, FK_FX_RATE, bdtToUsd, usdToBdt, fmtCount } from '@fastkesh/shared/utils.js';

/* ── Helpers ──────────────────────────────────────────── */
// fmt, fmtBDT, fmtUSD imported from shared utils
const fmtNum = fmtCount; // alias for backward compatibility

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

const pctChange = (current, previous) => {
  if (current == null || previous == null || previous === 0) return null;
  const diff = ((current - previous) / Math.abs(previous)) * 100;
  return (diff >= 0 ? '+' : '') + diff.toFixed(1) + '%';
};

/* ── Sparkline ────────────────────────────────────────── */
// Fixed-size chart avoids the ResponsiveContainer width/height=-1 flash warning
const Sparkline = ({ data, color }) => (
  <div style={{ width: 60, height: 24, overflow: 'hidden', lineHeight: 0 }}>
    <AreaChart width={60} height={24} data={data}>
      <Area type="monotone" dataKey="value" stroke={color} fill={color} fillOpacity={0.2} strokeWidth={1.5} dot={false} isAnimationActive={false} />
    </AreaChart>
  </div>
);

import { KpiCard } from '../components/FKComponents';

/* ── Custom Tooltips ──────────────────────────────────── */
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#fff', border: '1px solid #f1f5f9', borderRadius: 8, padding: '10px 14px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
      <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>{label}</div>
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

  /* Real Data Mapping */
  const chartData = (stats?.volumeTrends || []).map(v => ({
    date:   v.date?.split('-').slice(1).join('/') ?? v.date,
    volume: parseFloat(v.value) || 0,
  }));

  const donutData = (stats?.transactionsByStatus || []).map(s => ({
    name: s.status,
    value: s.count,
    color: s.status === 'COMPLETED' ? '#00b853' : s.status === 'FAILED' ? '#ef4444' : '#f59e0b'
  }));

  const corridorData = (stats?.topCorridors || []).map(c => ({
    name: c.code,
    value: c.volume
  }));

  const recentTxns   = (stats?.recentTransactions || []).slice(0, 5);
  const topMerchants = (stats?.topMerchants || []).slice(0, 5);
  const activityLog  = (stats?.recentActivity || stats?.auditLog || []).slice(0, 5);

  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  /* ── Columns ── */
  const txnCols = [
    {
      title: 'Merchant',
      dataIndex: 'merchantName',
      render: (m) => (
        <Space size={8}>
          <Avatar size={24} src={`https://api.dicebear.com/7.x/initials/svg?seed=${m}&backgroundColor=f1f5f9&color=64748b`} style={{ borderRadius: 6 }} />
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
      render: (v) => <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748b' }}>${fmt(v)}</span>,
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
      render: (t) => <span style={{ fontSize: 11, color: '#94a3b8' }}>{timeAgo(t)}</span>,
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
            <h1 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Command Center
            </h1>
            <Badge status="success" text={<span style={{ fontSize: 11, color: '#00b853', fontWeight: 500 }}>Live Updates</span>} />
          </div>
          <p style={{ fontSize: 12.5, color: '#94a3b8', margin: 0 }}>
            Overview of platform activity and key performance indicators.
          </p>
        </div>
        <Button
          icon={<RefreshCw size={13} style={{ marginRight: 4 }} />}
          size="small"
          style={{ fontSize: 12, fontWeight: 600, borderRadius: 8, borderColor: '#e2e8f0', color: '#64748b' }}
          onClick={handleRefresh}
          loading={refreshing}
        >
          Refresh Data
        </Button>
      </div>

      {/* ══ SECTION 2 — KPI Row with Sparklines ══ */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Net Profit Balance</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: '#0f172a' }}>${fmt(stats?.platformBalanceUsd)}</span>
                <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>/ {fmtBDT(usdToBdt(stats?.platformBalanceUsd))}</span>
              </div>
              <div style={{ fontSize: 11, color: '#00b853', fontWeight: 600, marginTop: 4 }}>
                {pctChange(stats?.platformBalanceUsd, stats?.previousProfitBalance)} vs last mo
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(0,184,83,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={20} color="#00b853" />
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Gross Volume (7D)</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-primary)' }}>৳{fmtNum(stats?.grossVolume7d_bdt)}</span>
                <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(stats?.grossVolume7d_bdt))}</span>
              </div>
              <div style={{ fontSize: 11, color: '#00b853', fontWeight: 600, marginTop: 4 }}>
                {pctChange(stats?.grossVolume7d_bdt, stats?.previousGrossVolume7d_bdt)} vs prior wk
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={20} color="#3b82f6" />
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Partner Commissions</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: '#0f172a' }}>${fmt(stats?.partnerCommissions7d)}</span>
                <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>/ {fmtBDT(usdToBdt(stats?.partnerCommissions7d))}</span>
              </div>
              <div style={{ fontSize: 11, color: '#6366f1', fontWeight: 600, marginTop: 4 }}>
                +25.0% profit shared
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={20} color="#6366f1" />
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Net Revenue (7D)</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: '#0f172a' }}>${fmt(stats?.netRevenue7d)}</span>
                <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>/ {fmtBDT(usdToBdt(stats?.netRevenue7d))}</span>
              </div>
              <div style={{ fontSize: 11, color: '#f59e0b', fontWeight: 600, marginTop: 4 }}>
                {pctChange(stats?.netRevenue7d, stats?.previousNetRevenue7d)} margin up
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={20} color="#f59e0b" />
            </div>
          </div>
        </Col>
      </Row>

      {/* ══ SECTION 3 — Modern Charts Row ══ */}
      {/* ══ SECTION 3 — Main Content Row ══ */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {/* Main Area Chart */}
        <Col span={16}>
          <div className="fk-card" style={{ height: '100%' }}>
            <div className="fk-card-header">
              <div>
                <div className="fk-card-title" style={{ fontSize: 13 }}>Settlement Volume Trends</div>
                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>Daily transaction volume over 14 days</div>
              </div>
            </div>
            <div className="fk-card-body" style={{ paddingTop: 10 }}>
              {chartData.length > 0 ? (
                <div style={{ height: 180, minHeight: 180 }}>
                  <ResponsiveContainer width="100%" height="100%" debounce={100} minWidth={0} minHeight={0}>
                    <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradVol" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} dy={5} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={v => `৳${v/1000}k`} />
                      <RTooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="volume" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gradVol)" activeDot={{ r: 4, fill: '#3b82f6', stroke: '#fff', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Empty description={<span style={{ fontSize: 11 }}>No volume data</span>} image={Empty.PRESENTED_IMAGE_SIMPLE} />
                </div>
              )}
            </div>
          </div>
        </Col>

        {/* System Health moved up */}
        <Col span={8}>
          <div className="fk-card" style={{ height: '100%' }}>
             <div className="fk-card-header">
                <div className="fk-card-title">System Health</div>
             </div>
             <div className="fk-card-body" style={{ padding: '24px 20px' }}>
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>API Gateway</span>
                    <span style={{ color: '#00b853' }}>{stats?.uptime || '99.9'}% Uptime</span>
                  </div>
                  <Progress percent={parseFloat(stats?.uptime || 99.9)} showInfo={false} strokeColor="#00b853" size="small" trailColor="#f1f5f9" />
                </div>
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>Settlement Engine</span>
                    <span style={{ color: '#3b82f6' }}>{stats?.engineStatus || 'Active'}</span>
                  </div>
                  <Progress percent={stats?.engineLoad || 0} showInfo={false} strokeColor="#3b82f6" size="small" trailColor="#f1f5f9" />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>Database Load</span>
                    <span style={{ color: '#f59e0b' }}>{stats?.dbLoad > 70 ? 'High' : 'Optimal'}</span>
                  </div>
                  <Progress percent={stats?.dbLoad || 0} showInfo={false} strokeColor="#f59e0b" size="small" trailColor="#f1f5f9" />
                </div>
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
