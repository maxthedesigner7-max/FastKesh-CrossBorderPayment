import React, { useEffect, useState } from 'react';
import { Row, Col } from 'antd';
import { Wallet } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import StatTile from '@fastkesh/shared/StatTile.jsx';
import EmptyState from '@fastkesh/shared/EmptyState.jsx';
import { getBalances } from '../api';
import { fmt } from '@fastkesh/shared/utils.js';

export default function Balances() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { getBalances().then(setData).catch(() => setData({ balances: [] })).finally(() => setLoading(false)); }, []);
  const sym = (c) => (c === 'USD' ? '$' : c === 'BDT' ? '৳' : `${c} `);

  return (
    <div className="fade-in">
      <PageHeader title="Balances" subtitle="Your available balance by currency, derived from the ledger" />
      {!loading && !(data?.balances || []).length ? (
        <div className="fk-card"><EmptyState title="No balances yet" hint="Your balance grows as completed payments settle." /></div>
      ) : (
        <Row gutter={[16, 16]}>
          {(data?.balances || []).map((b) => (
            <Col xs={24} sm={12} md={8} key={b.currency}>
              <StatTile label={`${b.currency} available`} value={`${sym(b.currency)}${fmt(b.available)}`} icon={Wallet} />
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
