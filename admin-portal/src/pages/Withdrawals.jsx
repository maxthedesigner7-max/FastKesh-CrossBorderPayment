import React, { useState } from 'react';
import { Table, Button, Tag, Space, Typography, Input, Row, Col, Dropdown, Modal, App, Select } from 'antd';
import { RefreshCw, ArrowDownLeft, MoreHorizontal, Activity, CheckCircle, Clock, Building2, Coins, Search } from 'lucide-react';
import { KpiCard, MonoId } from '../components/FKComponents';
import { getWithdrawals, approveWithdrawal, completeWithdrawal, rejectWithdrawal } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd, usdToBdt } from '@fastkesh/shared/utils.js';
import useServerTable, { countOf, amountOf } from '@fastkesh/shared/useServerTable.js';
import useDebouncedValue from '@fastkesh/shared/useDebouncedValue.js';
import dayjs from 'dayjs';

const { Text } = Typography;

export default function Withdrawals() {
  const { message } = App.useApp();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const q = useDebouncedValue(search.trim());

  // Server-paged; the KPI summary covers every payout, not just this page.
  const { rows, summary, loading, pagination, reload: load } =
    useServerTable(getWithdrawals, { filters: { q, status } });

  // Payout amounts are local (BDT); fold any USD rows in at the display rate.
  const bdtFor = (st) => amountOf(summary, st, 'BDT') + usdToBdt(amountOf(summary, st, 'USD'));
  const totalDispatched = bdtFor('COMPLETED');
  const pendingAmount = bdtFor('PENDING') + bdtFor('APPROVED');
  const total = summary?.total ?? 0;
  const successRate = total ? ((countOf(summary, 'COMPLETED') / total) * 100).toFixed(1) : 0;

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      render: (id) => <MonoId>{id?.substring(0, 12).toUpperCase()}…</MonoId>,
    },
    {
      title: 'Merchant',
      dataIndex: 'merchantName',
      render: (name) => (
        <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)', fontWeight: 600 }}>{name || '—'}</Text>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      render: (amt) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>
            {fmtUSD(bdtToUsd(amt))}
          </div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 600 }}>
            ≈ {fmtBDT(amt)}
          </div>
        </div>
      ),
    },
    {
      title: 'Recipient',
      dataIndex: 'accountName',
      render: (name) => (
        <Text style={{ fontSize: 13, color: 'var(--fk-text-primary)', fontWeight: 500 }}>{name || '—'}</Text>
      ),
    },
    {
      title: 'Method',
      dataIndex: 'bankName',
      render: (bank) => {
        const isCrypto = bank?.includes('USDT') || bank?.includes('BTC') || bank?.includes('USDC');
        return (
          <Tag style={{
            background: isCrypto ? 'var(--fk-warning-soft)' : 'var(--fk-info-soft)',
            color: isCrypto ? 'var(--fk-warning)' : 'var(--fk-info)',
            border: 'none',
            borderRadius: 6,
            fontWeight: 600,
            padding: '2px 8px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4
          }}>
            {isCrypto ? <Coins size={10} /> : <Building2 size={10} />}
            {bank || '—'}
          </Tag>
        );
      },
    },
    {
      title: 'Account',
      dataIndex: 'accountNumber',
      render: (num) => (
        <Text style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)' }}>
          {num || '—'}
        </Text>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (status) => {
        const map = {
          COMPLETED: { color: 'success', label: 'Completed' },
          APPROVED:  { color: 'warning', label: 'Processing' },
          PENDING:   { color: 'processing', label: 'Pending' },
          REJECTED:  { color: 'error', label: 'Rejected' },
        };
        const s = map[status] || { color: 'default', label: status };
        return <Tag color={s.color} style={{ borderRadius: 6, fontWeight: 600 }}>{s.label}</Tag>;
      }
    },
    {
      title: 'Requested',
      dataIndex: 'createdAt',
      render: (t) => (
        <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{dayjs(t).format('DD/MM/YYYY HH:mm')}</Text>
      ),
    },
    {
      title: 'Actions',
      align: 'right',
      render: (_, record) => {
        const menuItems = [
          record.status === 'PENDING' && {
            key: 'approve',
            label: 'Approve',
            icon: <CheckCircle size={14} />,
            onClick: async () => {
              try {
                await approveWithdrawal(record.id);
                message.success('Withdrawal approved.');
                load();
              } catch (e) {
                message.error(e.message);
              }
            }
          },
          record.status === 'APPROVED' && {
            key: 'complete',
            label: 'Mark completed',
            icon: <Activity size={14} />,
            onClick: async () => {
              try {
                await completeWithdrawal(record.id);
                message.success('Withdrawal marked as completed');
                load();
              } catch (e) {
                message.error(e.message);
              }
            }
          },
          (record.status === 'PENDING' || record.status === 'APPROVED') && {
            key: 'reject',
            label: 'Reject',
            danger: true,
            icon: <MoreHorizontal size={14} />,
            onClick: () => {
              Modal.confirm({
                title: 'Reject withdrawal',
                content: record.status === 'APPROVED'
                  ? 'This payout is already approved. Rejecting it reverses the ledger: the merchant gets the USD back and the agent\'s float movements are undone.'
                  : 'Are you sure you want to reject this request?',
                onOk: async () => {
                  try {
                    await rejectWithdrawal(record.id, 'Manually rejected by admin');
                    message.success('Withdrawal rejected');
                    load();
                  } catch (e) {
                    message.error(e.message);
                  }
                }
              });
            }
          }
        ].filter(Boolean);

        return (
          <Dropdown menu={{ items: menuItems }} trigger={['click']}>
            <Button type="text" icon={<MoreHorizontal size={16} />} />
          </Dropdown>
        );
      },
    },
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            Dashboard <span style={{ opacity: 0.5 }}>/</span> Withdrawals
          </div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Withdrawals</h1>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
            Every merchant payout to a customer.
          </Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={load} loading={loading} style={{ borderRadius: 8 }}>
            Refresh
          </Button>
        </Space>
      </div>

      {/* ── KPIs ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Total dispatched"
            value={fmtUSD(bdtToUsd(totalDispatched))}
            icon={ArrowDownLeft}
            iconBg="var(--fk-info-soft)"
            iconColor="var(--fk-info)"
            subValue={`≈ ${fmtBDT(totalDispatched)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Pending review"
            value={fmtUSD(bdtToUsd(pendingAmount))}
            icon={Clock}
            iconBg="var(--fk-warning-soft)"
            iconColor="var(--fk-warning)"
            subValue={`≈ ${fmtBDT(pendingAmount)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Success rate"
            value={`${successRate}%`}
            icon={CheckCircle}
            iconBg="var(--fk-info-soft)"
            iconColor="var(--fk-info)"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Total"
            value={total.toLocaleString()}
            icon={Activity}
            iconBg="var(--fk-surface-2)"
            iconColor="var(--fk-text-secondary)"
          />
        </Col>
      </Row>

      {/* ── Table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <Space size="middle" wrap>
            <Input
              allowClear
              prefix={<Search size={14} style={{ color: 'var(--fk-text-muted)' }} />}
              placeholder="Recipient, account, merchant or ID"
              style={{ width: 320, borderRadius: 8 }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Select value={status} onChange={setStatus} style={{ width: 170 }}
              options={[['ALL', 'All statuses'], ['PENDING', 'Pending'], ['APPROVED', 'Approved'], ['COMPLETED', 'Completed'], ['REJECTED', 'Rejected']]
                .map(([value, label]) => ({ value, label }))} />
          </Space>
          {(search || status !== 'ALL') && (
            <Button type="text" onClick={() => { setSearch(''); setStatus('ALL'); }} style={{ fontWeight: 600 }}>Reset</Button>
          )}
        </div>
        <Table
          columns={columns}
          dataSource={rows}
          rowKey="id"
          loading={loading}
          pagination={pagination}
          size="small"
          scroll={{ x: 'max-content' }}
        />
      </div>
    </div>
  );
}
