import React, { useEffect, useState, useCallback } from 'react';
import { Table, Tag, Button, Segmented, App, Modal, Input, Tooltip } from 'antd';
import { Check, X, ExternalLink, RefreshCw } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import { getSettlements, approveSettlement, rejectSettlement } from '../api';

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

  const load = useCallback(() => {
    setLoading(true);
    getSettlements(filter === 'ALL' ? undefined : filter)
      .then((r) => setRows(Array.isArray(r) ? r : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const doApprove = (r) => modal.confirm({
    title: 'Approve settlement',
    content: `Send ${r.amountToken} USDT to ${r.toAddress}? This queues an on-chain transfer.`,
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
    { title: '', align: 'right', render: (_, r) => r.status === 'REQUESTED' ? (
      <span style={{ display: 'inline-flex', gap: 6 }}>
        <Button size="small" type="primary" icon={<Check size={13} />} onClick={() => doApprove(r)}>Approve</Button>
        <Button size="small" danger icon={<X size={13} />} onClick={() => doReject(r)} />
      </span>
    ) : r.approvedBy ? <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>by {r.approvedBy}</span> : null },
  ];

  return (
    <div className="fade-in">
      <PageHeader
        title="Crypto Settlements"
        subtitle="Merchant USDT withdrawals. Approve or reject the ones awaiting review."
        actions={<Button icon={<RefreshCw size={14} />} onClick={load}>Refresh</Button>}
      />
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
