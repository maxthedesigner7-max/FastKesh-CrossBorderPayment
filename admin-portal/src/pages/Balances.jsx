import React, { useEffect, useState } from 'react';
import { Row, Col, Table, Segmented, Tag } from 'antd';
import { Wallet, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import StatTile from '@fastkesh/shared/StatTile.jsx';
import EmptyState from '@fastkesh/shared/EmptyState.jsx';
import { getBalances, getBalanceLedger } from '../api';
import { fmt } from '@fastkesh/shared/utils.js';
import useServerTable from '@fastkesh/shared/useServerTable.js';

export default function Balances() {
  const [data, setData] = useState(null);
  const [ccy, setCcy] = useState('USD');

  useEffect(() => { getBalances().then(setData).catch(() => setData({ balances: [] })); }, []);
  // The platform ledger, a page at a time (it used to load every entry to show 50).
  const { rows: ledger, total, loading, pagination } =
    useServerTable(getBalanceLedger, { pageSize: 12, filters: { currency: ccy } });

  const symbol = (c) => (c === 'USD' ? '$' : c === 'BDT' ? '৳' : `${c} `);
  const cols = [
    { title: 'Type', dataIndex: 'entryType', render: (t) => <Tag color={t === 'CREDIT' ? 'success' : 'error'}>{t}</Tag> },
    { title: 'Description', dataIndex: 'description' },
    { title: 'Amount', dataIndex: 'amount', align: 'right', render: (v, r) => (
      <span style={{ fontWeight: 700, color: r.entryType === 'CREDIT' ? 'var(--fk-success)' : 'var(--fk-danger)' }}>
        {r.entryType === 'CREDIT' ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />} {symbol(ccy)}{fmt(v)}
      </span>
    ) },
    { title: 'Balance after', dataIndex: 'balanceAfter', align: 'right', render: (v) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{symbol(ccy)}{fmt(v)}</span> },
    { title: 'When', dataIndex: 'createdAt', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleString() : '—'}</span> },
  ];

  return (
    <div className="fade-in">
      <PageHeader title="Balances" subtitle={data?.accountLabel || 'Platform treasury, derived from the ledger'} />
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {(data?.balances || []).map((b) => (
          <Col xs={24} sm={8} key={b.currency}>
            <StatTile label={`${b.currency} available`} value={`${symbol(b.currency)}${fmt(b.available)}`} icon={Wallet} />
          </Col>
        ))}
      </Row>

      <div className="fk-card">
        <div className="fk-card-header">
          <div className="fk-card-title">Ledger activity</div>
          <Segmented size="small" value={ccy} onChange={setCcy} options={(data?.balances || [{ currency: 'USD' }]).map((b) => b.currency)} />
        </div>
        {!loading && total === 0 ? (
          <EmptyState title="No ledger entries yet" hint="Movements appear here once transactions settle in this currency." />
        ) : (
          <Table dataSource={ledger} columns={cols} rowKey="id" size="small" pagination={pagination} loading={loading} />
        )}
      </div>
    </div>
  );
}
