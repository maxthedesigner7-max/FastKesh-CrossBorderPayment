import React, { useEffect, useState } from 'react';
import { Table, Input, Avatar } from 'antd';
import { Search, Contact } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import EmptyState from '@fastkesh/shared/EmptyState.jsx';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import { getCustomers } from '../api';
import { fmt } from '@fastkesh/shared/utils.js';

export default function Customers() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  useEffect(() => { getCustomers().then((r) => setRows(Array.isArray(r) ? r : [])).catch(() => setRows([])).finally(() => setLoading(false)); }, []);

  const filtered = rows.filter((r) =>
    (r.name || '').toLowerCase().includes(q.toLowerCase()) || (r.phone || '').includes(q));

  const cols = [
    { title: 'Recipient', dataIndex: 'name', render: (n, r) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Avatar size={30} src={avatarDataUri(n || r.phone)} style={{ borderRadius: 8 }} />
        <div>
          <div style={{ fontWeight: 600, fontSize: 13 }}>{n || 'Unnamed'}</div>
          <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontFamily: 'var(--fk-font-mono)' }}>{r.phone}</div>
        </div>
      </div>
    ) },
    { title: 'Method', dataIndex: 'preferredMethod', render: (m) => m || '—' },
    { title: 'Payouts', dataIndex: 'payoutCount', align: 'right' },
    { title: 'Total paid out', dataIndex: 'totalPaidOut', align: 'right', render: (v, r) => <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{r.currency === 'USD' ? '$' : '৳'}{fmt(v)}</span> },
    { title: 'Last seen', dataIndex: 'lastSeen', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleDateString() : '—'}</span> },
  ];

  return (
    <div className="fade-in">
      <PageHeader
        title="Customers"
        subtitle="Distinct payout recipients across all merchants"
        actions={<Input prefix={<Search size={14} />} placeholder="Search name or number" value={q} onChange={(e) => setQ(e.target.value)} allowClear style={{ width: 260 }} />}
      />
      <div className="fk-card">
        {!loading && rows.length === 0 ? (
          <EmptyState icon={Contact} title="No customers yet"
            hint="A customer appears here after their first payout. Run a payout via POST /api/v1/payouts to populate this." />
        ) : (
          <Table dataSource={filtered} columns={cols} rowKey="phone" size="small" loading={loading} pagination={{ pageSize: 12 }} />
        )}
      </div>
    </div>
  );
}
