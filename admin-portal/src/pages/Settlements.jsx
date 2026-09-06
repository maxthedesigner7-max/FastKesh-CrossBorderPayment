import React, { useEffect, useState, useCallback } from 'react';
import { Table, Tag, Button, Segmented, App, Modal, Input, Tooltip, Alert } from 'antd';
import { Check, X, ExternalLink, RefreshCw, Wallet } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import {
  getSettlements, getSettlementMode, approveSettlement, rejectSettlement, markSettlementPaid,
} from '../api';

const COLOR = {
  REQUESTED: 'warning', APPROVED: 'processing', SUBMITTED: 'processing',
  CONFIRMED: 'success', FAILED: 'error', REJECTED: 'default',
};
const TRONSCAN = 'https://tronscan.org/#/transaction/';

export default function Settlements() {
  const { message, modal } = App.useApp();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [mode, setMode] = useState('auto');

  const load = useCallback(() => {
    setLoading(true);
    getSettlements(filter === 'ALL' ? undefined : filter)
      .then((r) => setRows(Array.isArray(r) ? r : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);
  useEffect(() => { getSettlementMode().then((m) => setMode(m?.mode || 'auto')).catch(() => {}); }, []);

  const manual = mode === 'manual';

  const doApprove = (r) => modal.confirm({
    title: 'Approve settlement',
    content: manual
      ? `Clear ${r.amountToken} USDT to ${r.toAddress} for pay-out. You then send it from your own wallet and record the tx hash here.`
      : `Send ${r.amountToken} USDT to ${r.toAddress}? This queues an on-chain transfer.`,
    okText: 'Approve',
    onOk: () => approveSettlement(r.id).then(() => { message.success('Approved'); load(); }).catch((e) => message.error(e.message || 'Failed')),
  });

  const doReject = (r) => {
    let reason = '';
    modal.confirm({
      title: 'Reject settlement',
      content: <Input placeholder="Reason (shown to the merchant)" onChange={(e) => { reason = e.target.value; }} />,
      okText: 'Reject', okButtonProps: { danger: true },
      onOk: () => rejectSettlement(r.id, reason).then(() => { message.success('Rejected — reserve credited back'); load(); }).catch((e) => message.error(e.message || 'Failed')),
    });
  };

  const doMarkPaid = (r) => {
    let txHash = '';
    modal.confirm({
      title: 'Mark settlement as paid',
      icon: null,
      content: (
        <div>
          <p style={{ marginTop: 0 }}>
            Confirm you have sent <strong>{r.amountToken} USDT</strong> to
            <br /><span style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12 }}>{r.toAddress}</span>
          </p>
          <Input placeholder="On-chain transaction hash" onChange={(e) => { txHash = e.target.value; }} />
          <p style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 0 }}>
            The merchant is notified (<code>payout.completed</code>) and the reserved USD is finalised.
          </p>
        </div>
      ),
      okText: 'Mark as paid',
      onOk: () => {
        if (!txHash.trim()) { message.error('Paste the transaction hash'); return Promise.reject(); }
        return markSettlementPaid(r.id, txHash.trim())
          .then(() => { message.success('Recorded — merchant notified'); load(); })
          .catch((e) => { message.error(e.message || 'Failed'); return Promise.reject(e); });
      },
    });
  };

  const cols = [
    { title: 'Requested', dataIndex: 'requestedAt', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleString() : '—'}</span> },
    { title: 'Merchant', dataIndex: 'merchantId', render: (v) => <span style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 11 }}>{String(v).slice(0, 8)}</span> },
    { title: 'Amount', dataIndex: 'amountUsd', align: 'right', render: (v, r) => <span style={{ fontWeight: 700 }}>${Number(v).toLocaleString()} <span style={{ color: 'var(--fk-text-muted)', fontWeight: 400 }}>→ {r.amountToken} USDT</span></span> },
    { title: 'To', dataIndex: 'toAddress', render: (v) => <Tooltip title={v}><span style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 11 }}>{v ? `${v.slice(0, 6)}…${v.slice(-4)}` : '—'}</span></Tooltip> },
    { title: 'Status', dataIndex: 'status', render: (s, r) => (
      <span>
        <Tag color={COLOR[s] || 'default'}>{s}</Tag>
        {r.confirmations > 0 && <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{r.confirmations} conf</span>}
        {r.failureReason && <div style={{ fontSize: 11, color: 'var(--fk-danger)' }}>{r.failureReason}</div>}
      </span>
    ) },
    { title: 'Tx', dataIndex: 'txHash', render: (v) => v
      ? <a href={TRONSCAN + v} target="_blank" rel="noreferrer" style={{ fontSize: 11 }}>{v.slice(0, 10)}… <ExternalLink size={10} /></a>
      : <span style={{ color: 'var(--fk-text-muted)' }}>—</span> },
    { title: '', align: 'right', render: (_, r) => {
      if (r.status === 'REQUESTED') return (
        <span style={{ display: 'inline-flex', gap: 6 }}>
          <Button size="small" type="primary" icon={<Check size={13} />} onClick={() => doApprove(r)}>Approve</Button>
          <Button size="small" danger icon={<X size={13} />} onClick={() => doReject(r)} />
        </span>
      );
      if (r.status === 'APPROVED' || r.status === 'SUBMITTED') return (
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          {r.approvedBy && <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>by {r.approvedBy}</span>}
          <Button size="small" icon={<Wallet size={13} />} onClick={() => doMarkPaid(r)}>Mark as paid</Button>
        </span>
      );
      return r.approvedBy ? <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>by {r.approvedBy}</span> : null;
    } },
  ];

  return (
    <div className="fade-in">
      <PageHeader
        title="Crypto Settlements"
        subtitle="Merchant USDT withdrawals. Approve or reject the ones awaiting review."
        actions={<Button icon={<RefreshCw size={14} />} onClick={load}>Refresh</Button>}
      />
      {manual && (
        <Alert
          type="info" showIcon icon={<Wallet size={16} />} style={{ marginBottom: 12 }}
          message="Manual settlement mode"
          description="Approved payouts are not sent on-chain automatically. Send the USDT from your own wallet, then use “Mark as paid” to record the tx hash and notify the merchant."
        />
      )}
      <div className="fk-card">
        <div className="fk-card-header">
          <div className="fk-card-title">{rows.length} request{rows.length !== 1 ? 's' : ''}</div>
          <Segmented size="small" value={filter} onChange={setFilter}
            options={['ALL', 'REQUESTED', 'APPROVED', 'SUBMITTED', 'CONFIRMED', 'FAILED', 'REJECTED']} />
        </div>
        <Table dataSource={rows} columns={cols} rowKey="id" size="small" loading={loading} pagination={{ pageSize: 15 }} />
      </div>
    </div>
  );
}
