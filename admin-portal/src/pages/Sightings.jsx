import React, { useEffect, useState, useCallback } from 'react';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import { Table, Tag, Segmented, Button, Row, Col } from 'antd';
import { RefreshCw, Radio, AlertTriangle } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import StatTile from '@fastkesh/shared/StatTile.jsx';
import { getSightings, getSightingStats } from '../api';

const COLOR = { UNMATCHED: 'warning', MATCHED: 'success', IGNORED: 'default', DUPLICATE: 'default' };

export default function Sightings() {
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const { rows, total, loading, pagination, reload } =
    useServerTable(getSightings, { pageSize: 20, filters: { status: filter } });

  const loadStats = useCallback(() => {
    getSightingStats().then(setStats).catch(() => setStats(null));
  }, []);
  // The table loads itself (and on every page/filter change); stats once, then with the poll.
  const load = useCallback(() => { reload(); loadStats(); }, [reload, loadStats]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  const cols = [
    { title: 'Sighted', dataIndex: 'sightedAt', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleTimeString() : '—'}</span> },
    { title: 'Source', dataIndex: 'source', render: (v) => <Tag>{v}</Tag> },
    { title: 'Provider', dataIndex: 'provider' },
    { title: 'Agent', dataIndex: 'agentName', render: (v, r) => v || (r.agentId ? String(r.agentId).slice(0, 8) : <span style={{ color: 'var(--fk-text-muted)' }}>—</span>) },
    { title: 'TrxID', dataIndex: 'trxId', render: (v) => <span style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12 }}>{v}</span> },
    { title: 'Amount', dataIndex: 'amount', align: 'right', render: (v) => <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>৳{Number(v).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span> },
    { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={COLOR[s] || 'default'}>{s}</Tag> },
    { title: 'Matched txn', dataIndex: 'matchedTransactionId', render: (v) => v ? <span style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 11 }}>{String(v).slice(0, 8)}</span> : <span style={{ color: 'var(--fk-text-muted)' }}>—</span> },
  ];

  return (
    <div className="fade-in">
      <PageHeader
        title="Wallet Sightings"
        subtitle="Every inbound payment event each rail reports, and how the matcher resolved it."
        actions={<Button icon={<RefreshCw size={14} />} onClick={load}>Refresh</Button>}
      />
      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} sm={12}><StatTile label="Unmatched (24h)" value={stats?.unmatched ?? '—'} icon={AlertTriangle} /></Col>
        <Col xs={24} sm={12}><StatTile label="Oldest unmatched" value={stats?.unmatchedOldestMinutes != null ? `${stats.unmatchedOldestMinutes} min` : '—'} icon={Radio} /></Col>
      </Row>
      <div className="fk-card">
        <div className="fk-card-header">
          <div className="fk-card-title">{total.toLocaleString()} sighting{total !== 1 ? 's' : ''}</div>
          <Segmented size="small" value={filter} onChange={setFilter} options={['ALL', 'UNMATCHED', 'MATCHED', 'IGNORED', 'DUPLICATE']} />
        </div>
        <Table dataSource={rows} columns={cols} rowKey="id" size="small" loading={loading} pagination={pagination} />
      </div>
    </div>
  );
}
