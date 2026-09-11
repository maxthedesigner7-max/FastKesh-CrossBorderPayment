import React, { useState } from 'react';
import { Table, Input, Avatar } from 'antd';
import { Search, Contact } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import EmptyState from '@fastkesh/shared/EmptyState.jsx';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import { getCustomers } from '../api';
import { fmt } from '@fastkesh/shared/utils.js';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import useDebouncedValue from '@fastkesh/shared/useDebouncedValue.js';

export default function Customers() {
  const [q, setQ] = useState('');
  const search = useDebouncedValue(q.trim());
  // Grouped by recipient and paged in the database.
  const { rows, total, loading, pagination } =
    useServerTable(getCustomers, { pageSize: 12, filters: { q: search } });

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
        {!loading && total === 0 && !search ? (
          <EmptyState icon={Contact} title="No customers yet"
            hint="A recipient appears here after a merchant's first payout to them." />
        ) : (
          <Table dataSource={rows} columns={cols} rowKey="phone" size="small" loading={loading} pagination={pagination} />
        )}
      </div>
    </div>
  );
}
