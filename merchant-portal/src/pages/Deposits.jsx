import React, { useState, useEffect, useCallback } from 'react';
import { Table, Tag, Space, Typography, Drawer, Descriptions, Button, Row, Col, Input } from 'antd';
import {
  ArrowDownLeft,
  Activity,
  Clock,
  ShieldCheck,
  Search,
  RefreshCw,
  ChevronRight,
  ArrowUpRight,
  TrendingUp,
  DollarSign
} from 'lucide-react';
import { getTransactions } from '../api';
import { fmtUSD, fmtBDT, usdToBdt, fmt } from '@fastkesh/shared/utils.js';
import KpiCard from '@fastkesh/shared/KpiCard.jsx';
import dayjs from 'dayjs';

const { Text } = Typography;

const STATE_CONFIG = {
  COMPLETED: { color: 'success', label: 'Settled' },
  VERIFIED:  { color: 'processing', label: 'Verified' },
  ASSIGNED:  { color: 'warning', label: 'In progress' },
  INIT:      { color: 'default', label: 'Initiated' },
  EXPIRED:   { color: 'error', label: 'Expired' },
  DISPUTED:  { color: 'orange', label: 'Disputed' },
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
      // Deposits = transactions where the merchant receives funds
      const deposits = res.filter(t => t.state === 'COMPLETED' || t.state === 'VERIFIED');
      setData(deposits);
    } catch { /* keep the last list on a failed refresh */ } finally { setLoading(false); }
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
      title: 'Reference',
      key: 'id',
      width: 280,
      render: (_, r) => (
        <Space size={14}>
          <div style={{ width: 36, height: 36, background: 'var(--fk-bg)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
            <TrendingUp size={16} color="var(--fk-primary)" />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)', fontFamily: 'var(--fk-font-mono)' }}>{r.externalId}</div>
            <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500, marginTop: 2 }}>ID {r.id?.substring(0, 8)}</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'USD received',
      dataIndex: 'usdAmount',
      align: 'right',
      render: (v, record) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--fk-success)', fontVariantNumeric: 'tabular-nums' }}>${fmt(v)}</div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 600 }}>≈ ৳{parseFloat(record.localAmount || 0).toLocaleString()} BDT</div>
        </div>
      ),
    },
    {
      title: 'Local amount',
      key: 'payout',
      render: (_, r) => (
        <Space size={12}>
          <Tag color="default" style={{ border: 'none', borderRadius: 6, fontSize: 10, fontWeight: 600, background: 'var(--fk-surface-2)', color: 'var(--fk-text-secondary)' }}>{r.targetCurrency}</Tag>
          <ArrowDownLeft size={12} color="var(--fk-success)" strokeWidth={3} />
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>{fmt(r.localAmount)}</div>
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'state',
      align: 'center',
      render: (v) => {
        const c = STATE_CONFIG[v] || STATE_CONFIG.INIT;
        return (
          <Tag color={c.color} style={{ borderRadius: 6, fontWeight: 600, padding: '2px 8px', fontSize: 11, border: 'none' }}>
            {c.label}
          </Tag>
        );
      },
    },
    {
      title: 'Received',
      dataIndex: 'createdAt',
      render: (v) => (
        <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600 }}>
          {dayjs(v).format('MMM DD, YYYY')}
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500, marginTop: 2 }}>{dayjs(v).format('HH:mm:ss')} UTC</div>
        </div>
      ),
    },
    {
      title: '',
      key: 'action',
      align: 'right',
      render: (_, r) => <Button type="text" icon={<ChevronRight size={18} color="var(--fk-text-muted)" />} onClick={() => setDetail(r)} style={{ borderRadius: 8 }} />,
    },
  ];

  return (
    <div className="fade-in" style={{ paddingBottom: 40 }}>

      {/* Page header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Deposits</h1>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Customer payments that have settled to your balance.</div>
        </div>
        <Space size={16}>
           <Button
             icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
             onClick={load}
             style={{ borderRadius: 8, height: 40 }}
           >Refresh</Button>
           <Button
             type="primary"
             icon={<ArrowUpRight size={16} />}
             style={{ borderRadius: 8, height: 40 }}
           >Export</Button>
        </Space>
      </div>

      {/* Insight bar */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard title="Total received" value={fmtUSD(stats.volume)} icon={DollarSign} iconColor="var(--fk-success)" iconBg="var(--fk-success-soft)" subValue={`≈ ${fmtBDT(usdToBdt(stats.volume))}`} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard title="Deposits" value={stats.total} icon={Activity} iconColor="var(--fk-info)" iconBg="var(--fk-info-soft)" subValue="all time" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard title="Settled" value={stats.completed} icon={ShieldCheck} iconColor="var(--fk-success)" iconBg="var(--fk-success-soft)" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard title="In progress" value={stats.pending} icon={Clock} iconColor="var(--fk-warning)" iconBg="var(--fk-warning-soft)" subValue="in verification" />
        </Col>
      </Row>

      {/* Main table */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '0 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              ['ALL', 'All activity'],
              ['COMPLETED', 'Settled'],
              ['VERIFIED', 'In progress'],
              ['EXPIRED', 'Expired']
            ].map(([key, label]) => (
              <button key={key} onClick={() => setFilter(key)} style={{
                padding: '20px 16px', border: 'none', background: 'none', cursor: 'pointer',
                fontSize: 11, fontWeight: filter === key ? 600 : 500,
                color: filter === key ? 'var(--fk-primary)' : 'var(--fk-text-muted)',
                borderBottom: filter === key ? '2px solid var(--fk-primary)' : '2px solid transparent',
                transition: 'all 0.2s',
              }}>
                {label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--fk-surface)', padding: '6px 16px', borderRadius: 8, border: '1px solid var(--fk-border)' }}>
            <Search size={14} color="var(--fk-text-muted)" />
            <Input
              placeholder="Search deposits…"
              variant="borderless"
              onChange={e => setSearchTerm(e.target.value)}
              style={{ width: 180, fontSize: 12, padding: 0 }}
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

      {/* Detail drawer */}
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
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--fk-success-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={22} color="var(--fk-success)" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Deposit</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Customer payment</div>
            </div>
          </div>
        }
      >
        {detail && (
          <Space direction="vertical" size={32} style={{ width: '100%' }}>
            <div style={{ padding: '32px', background: 'var(--fk-success-soft)', borderRadius: 12, textAlign: 'center' }}>
              <Text style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-success)', display: 'block', marginBottom: 12 }}>Amount received</Text>
              <div style={{ fontSize: 30, fontWeight: 700, color: 'var(--fk-success)', letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>${fmt(detail.usdAmount)}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--fk-text-muted)', marginTop: 4 }}>
                ≈ ৳{parseFloat(detail.localAmount || 0).toLocaleString()} BDT
              </div>
              <Tag color={STATE_CONFIG[detail.state]?.color} style={{ marginTop: 20, padding: '4px 12px', borderRadius: 6, fontWeight: 600, border: 'none', fontSize: 11 }}>
                {STATE_CONFIG[detail.state]?.label}
              </Tag>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 16 }}>Transaction details</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 600, fontSize: 11 }, content: { fontWeight: 600, fontSize: 12, fontFamily: 'var(--fk-font-mono)' } }}>
                <Descriptions.Item label="Reference">{detail.externalId}</Descriptions.Item>
                <Descriptions.Item label="Trace ID">{detail.id}</Descriptions.Item>
              </Descriptions>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 16 }}>Payment details</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 600, fontSize: 11 }, content: { fontWeight: 600, fontSize: 13 } }}>
                <Descriptions.Item label="FX rate">{parseFloat(detail.fxRate || 0).toFixed(6)}</Descriptions.Item>
                <Descriptions.Item label="Local amount"><span style={{ color: 'var(--fk-primary)', fontWeight: 600 }}>{fmt(detail.localAmount)} {detail.targetCurrency}</span></Descriptions.Item>
              </Descriptions>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 16 }}>Time</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 600, fontSize: 11 }, content: { fontWeight: 600, fontSize: 12 } }}>
                <Descriptions.Item label="Received">{dayjs(detail.createdAt).format('MMMM DD, YYYY · HH:mm:ss')}</Descriptions.Item>
                <Descriptions.Item label="Completed">{detail.completedAt ? dayjs(detail.completedAt).format('MMMM DD, YYYY · HH:mm:ss') : 'In progress'}</Descriptions.Item>
              </Descriptions>
            </div>
          </Space>
        )}
      </Drawer>
    </div>
  );
}
