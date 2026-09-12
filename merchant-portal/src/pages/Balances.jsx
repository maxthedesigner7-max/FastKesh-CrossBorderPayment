import React, { useEffect, useState, useCallback } from 'react';
import { Row, Col, Table, Tag, Button, Modal, Input, InputNumber, App, Tooltip, Alert } from 'antd';
import { Wallet, ArrowUpRight, Coins, ExternalLink } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import StatTile from '@fastkesh/shared/StatTile.jsx';
import EmptyState from '@fastkesh/shared/EmptyState.jsx';
import { fmt } from '@fastkesh/shared/utils.js';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import {
  getBalances, getSettlementBalance, getCryptoSettlements, requestSettlement, updateSettlementConfig,
} from '../api';

const COLOR = { REQUESTED: 'warning', APPROVED: 'processing', SUBMITTED: 'processing', CONFIRMED: 'success', FAILED: 'error', REJECTED: 'default' };
const TRONSCAN = 'https://tronscan.org/#/transaction/';
const sym = (c) => (c === 'USD' ? '$' : c === 'BDT' ? '৳' : `${c} `);

// Merchant-friendly wording for each payout state. APPROVED reads differently
// depending on whether the platform sends automatically or by hand.
const statusLabel = (s, manual) => ({
  REQUESTED: 'Under review',
  APPROVED: manual ? 'Approved — sending your USDT' : 'Approved — queued for transfer',
  SUBMITTED: 'Sent — awaiting confirmations',
  CONFIRMED: 'Completed',
  FAILED: 'Failed',
  REJECTED: 'Declined',
}[s] || s);

export default function Balances() {
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [bal, setBal] = useState(null);
  const [modal, setModal] = useState(false);
  const [amount, setAmount] = useState(null);
  const [addr, setAddr] = useState('');
  const [busy, setBusy] = useState(false);

  // Settlement history is paged on the server; the balances above it are single reads.
  const { rows, total, loading: rowsLoading, pagination, reload: reloadRows } =
    useServerTable(getCryptoSettlements, { pageSize: 10 });

  const loadBalances = useCallback(() => {
    getBalances().then(setData).catch(() => setData({ balances: [] }));
    getSettlementBalance().then((b) => { setBal(b); setAddr(b?.settlement?.address || ''); }).catch(() => setBal(null));
  }, []);

  const load = useCallback(() => { loadBalances(); reloadRows(); }, [loadBalances, reloadRows]);

  useEffect(() => { loadBalances(); }, [loadBalances]);
  // An in-flight settlement changes state on its own, so keep the page current.
  useEffect(() => { const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const withdrawable = Number(bal?.withdrawable || 0);
  const minUsd = Number(bal?.settlement?.minUsd || 10);
  const manual = bal?.mode === 'manual';

  const submit = async () => {
    if (!amount || amount < minUsd) return message.error(`Minimum settlement is $${minUsd}`);
    setBusy(true);
    try {
      if (addr && addr !== bal?.settlement?.address) await updateSettlementConfig({ address: addr });
      await requestSettlement({ amount, address: addr || undefined });
      message.success('Settlement requested');
      setModal(false); setAmount(null); load();
    } catch (e) {
      message.error(e.message || 'Failed');
    } finally { setBusy(false); }
  };

  const cols = [
    { title: 'Requested', dataIndex: 'requestedAt', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleString() : '—'}</span> },
    { title: 'Amount', dataIndex: 'amountUsd', align: 'right', render: (v, r) => <span style={{ fontWeight: 700 }}>${fmt(v)} <span style={{ color: 'var(--fk-text-muted)', fontWeight: 400 }}>→ {r.amountToken} USDT</span></span> },
    { title: 'To', dataIndex: 'toAddress', render: (v) => <Tooltip title={v}><span style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 11 }}>{v ? `${v.slice(0, 6)}…${v.slice(-4)}` : '—'}</span></Tooltip> },
    { title: 'Status', dataIndex: 'status', render: (s, r) => (
      <span>
        <Tag color={COLOR[s] || 'default'}>{statusLabel(s, manual)}</Tag>
        {s === 'SUBMITTED' && r.confirmations > 0 && <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{r.confirmations} conf</span>}
        {r.failureReason && <div style={{ fontSize: 11, color: 'var(--fk-danger)' }}>{r.failureReason}</div>}
      </span>
    ) },
    { title: 'Tx', dataIndex: 'txHash', render: (v) => v ? <a href={TRONSCAN + v} target="_blank" rel="noreferrer" style={{ fontSize: 11 }}>{v.slice(0, 10)}… <ExternalLink size={10} /></a> : <span style={{ color: 'var(--fk-text-muted)' }}>—</span> },
  ];

  return (
    <div className="fade-in">
      <PageHeader
        title="Balances"
        subtitle="Your available balance and USDT settlement history"
        actions={<Button type="primary" icon={<ArrowUpRight size={14} />} disabled={withdrawable < minUsd} onClick={() => setModal(true)}>Withdraw to USDT</Button>}
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={8}><StatTile label="Available" value={`$${fmt(bal?.available ?? 0)}`} icon={Wallet} /></Col>
        <Col xs={24} sm={8}><StatTile label="Reserved (in flight)" value={`$${fmt(bal?.reserved ?? 0)}`} icon={Coins} /></Col>
        <Col xs={24} sm={8}><StatTile label="Withdrawable" value={`$${fmt(withdrawable)}`} icon={ArrowUpRight} /></Col>
      </Row>

      {(data?.balances || []).length > 1 && (
        <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
          {(data.balances || []).map((b) => (
            <Col xs={24} sm={12} md={8} key={b.currency}>
              <StatTile label={`${b.currency} available`} value={`${sym(b.currency)}${fmt(b.available)}`} icon={Wallet} />
            </Col>
          ))}
        </Row>
      )}

      {manual && (
        <Alert
          type="info" showIcon style={{ marginBottom: 16 }}
          message="How settlements are paid"
          description="Once approved, our team sends the USDT from the treasury wallet and records the transaction here. You'll see the tx hash and status update to “Completed” when it lands on-chain — usually within a few business hours."
        />
      )}

      <div className="fk-card">
        <div className="fk-card-header"><div className="fk-card-title">Settlement history</div></div>
        {!rowsLoading && total === 0
          ? <EmptyState title="No settlements yet" hint={`Withdraw once your balance is at least $${minUsd}.`} />
          : <Table dataSource={rows} columns={cols} rowKey="id" size="small" loading={rowsLoading} pagination={pagination} />}
      </div>

      <Modal
        title="Withdraw to USDT (TRC20)"
        open={modal}
        onCancel={() => setModal(false)}
        onOk={submit}
        okText="Request settlement"
        confirmLoading={busy}
      >
        <div style={{ fontSize: 13, color: 'var(--fk-text-muted)', marginBottom: 16 }}>
          Withdrawable now: <strong style={{ color: 'var(--fk-text-primary)' }}>${fmt(withdrawable)}</strong>. Minimum ${minUsd}.
          Settlements over the platform threshold are reviewed before they are sent
          {manual ? '; the USDT is then transferred by our team and the tx hash posted here.' : '.'}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Amount (USD)</div>
        <InputNumber value={amount} onChange={setAmount} min={minUsd} max={withdrawable} style={{ width: '100%', marginBottom: 14 }} prefix="$" />
        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>USDT address (TRC20)</div>
        <Input value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="T..." />
      </Modal>
    </div>
  );
}
