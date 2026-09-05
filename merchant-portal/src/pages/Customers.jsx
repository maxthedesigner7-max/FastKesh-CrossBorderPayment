import React, { useEffect, useState } from 'react';
import { Table, Avatar } from 'antd';
import { Contact } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import EmptyState from '@fastkesh/shared/EmptyState.jsx';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import { getCustomers } from '../api';
import { fmt } from '@fastkesh/shared/utils.js';

export default function Customers() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { getCustomers().then((r) => setRows(Array.isArray(r) ? r : [])).catch(() => setRows([])).finally(() => setLoading(false)); }, []);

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
    { title: 'Total', dataIndex: 'totalPaidOut', align: 'right', render: (v, r) => <span style={{ fontWeight: 700 }}>{r.currency === 'USD' ? '$' : '৳'}{fmt(v)}</span> },
    { title: 'Last seen', dataIndex: 'lastSeen', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleDateString() : '—'}</span> },
  ];

  return (
    <div className="fade-in">
      <PageHeader title="Customers" subtitle="People you've paid out to" />
      <div className="fk-card">
        {!loading && rows.length === 0
          ? <EmptyState icon={Contact} title="No customers yet" hint="Your payout recipients appear here once you run your first payout." />
          : <Table dataSource={rows} columns={cols} rowKey="phone" size="small" loading={loading} pagination={{ pageSize: 12 }} />}
      </div>
    </div>
  );
}
