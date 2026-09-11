import React, { useState } from 'react';
import { Table, Button, Tag, Space, Typography, Input, Row, Col, Dropdown, App, Select } from 'antd';
import { Download, ArrowUpRight, MoreHorizontal, Activity, CheckCircle, Clock, Search } from 'lucide-react';
import { KpiCard, StatusBadge, MonoId } from '../components/FKComponents';
import { fmtBDT, fmtUSD } from '@fastkesh/shared/utils.js';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import useDebouncedValue from '@fastkesh/shared/useDebouncedValue.js';
import { getTransactions, verifyTransaction, completeTransaction, downloadReport } from '../api';
import dayjs from 'dayjs';

const STATES = ['ALL', 'INIT', 'ASSIGNED', 'PENDING_MATCH', 'VERIFIED', 'COMPLETED', 'EXPIRED', 'DISPUTED', 'REFUNDED'];

const { Text } = Typography;

export default function Transactions() {
  const { message } = App.useApp();
  const [search, setSearch] = useState('');
  const [state, setState] = useState('ALL');
  const [exporting, setExporting] = useState(false);
  const q = useDebouncedValue(search.trim());

  // Paged, filtered and searched on the server; the KPI summary covers every transaction.
  const { rows, summary, loading, pagination, reload: load, error } =
    useServerTable(getTransactions, { filters: { q, state } });
  const s = summary || {};

  const exportCsv = async () => {
    setExporting(true);
    try {
      const to = dayjs().format('YYYY-MM-DD');
      const from = dayjs().subtract(29, 'day').format('YYYY-MM-DD');
      const res = await downloadReport('transactions', from, to);
      message.success(res?.rows != null ? `Exported ${res.rows} transactions from the last 30 days` : 'Exported the last 30 days');
    } catch (e) {
      message.error(e.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'externalId',
      render: (id) => <MonoId>{id?.toUpperCase()}</MonoId>,
    },
    {
      title: 'Merchant ID',
      dataIndex: 'merchantId',
      render: (id) => <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)', fontWeight: 500 }}>{id?.substring(0, 8)}…</Text>,
    },
    {
      title: 'Amount (USD)',
      dataIndex: 'usdAmount',
      render: (amt) => (
        <div style={{ fontWeight: 700, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>
           {fmtUSD(amt)}
        </div>
      ),
    },
    {
      title: 'Local amount',
      dataIndex: 'localAmount',
      render: (amt) => (
        <div style={{ fontWeight: 600, color: 'var(--fk-text-muted)', fontVariantNumeric: 'tabular-nums' }}>
           {fmtBDT(amt)}
        </div>
      ),
    },
    {
      title: 'Fee rate',
      render: () => <Text style={{ fontSize: 12 }}>0.5%</Text>, // FastKesh standard margin
    },
    {
      title: 'Fee',
      render: (_, r) => (
        <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>
          {r.targetCurrency === 'BDT' ? fmtBDT(parseFloat(r.localAmount) * 0.005) : fmtUSD(parseFloat(r.localAmount) * 0.005)}
        </div>
      ),
    },
    {
      title: 'Currency',
      dataIndex: 'targetCurrency',
      render: (cur) => <Tag style={{ fontWeight: 600, border: 'none', background: 'var(--fk-surface-2)' }}>{cur}</Tag>,
    },
    {
      title: 'Method',
      dataIndex: 'provider',
      render: (method) => (
        <Tag style={{
          background: method?.toLowerCase() === 'bkash' ? '#d1005e' : 'var(--fk-info)',
          color: '#fff',
          border: 'none',
          borderRadius: 6,
          fontWeight: 600,
          padding: '2px 8px'
        }}>
          {method || 'bkash'}
        </Tag>
      ),
    },
    {
      title: 'Bank txn ID',
      dataIndex: 'providerReference',
      render: (id) => <Text style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12, fontWeight: 600 }}>{id || '-'}</Text>,
    },
    {
      title: 'Customer',
      dataIndex: 'beneficiaryNumber',
      render: (num) => <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)' }}>{num}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'state',
      render: (s) => <StatusBadge status={s} />,
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      render: (t) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{dayjs(t).format('DD/MM/YYYY HH:mm')}</Text>,
    },
    {
      title: 'Actions',
      align: 'right',
      render: (_, record) => {
        const menuItems = [
          (record.state === 'ASSIGNED' || record.state === 'EXPIRED') && {
            key: 'verify',
            label: 'Verify',
            icon: <CheckCircle size={14} />,
            onClick: async () => {
              try {
                await verifyTransaction(record.id);
                message.success('Transaction verified');
                load();
              } catch (e) {
                message.error(e.message);
              }
            }
          },
          (record.state !== 'COMPLETED' && record.state !== 'EXPIRED') && {
            key: 'complete',
            label: 'Force complete',
            icon: <Activity size={14} />,
            onClick: async () => {
              try {
                await completeTransaction(record.id);
                message.success('Transaction completed');
                load();
              } catch (e) {
                message.error(e.message);
              }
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
             Dashboard <span style={{ opacity: 0.5 }}>/</span> Transactions
          </div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Transactions</h1>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Every customer payment settled to a merchant.</Text>
        </div>
        <Space>
           <Button icon={<Download size={14} />} onClick={exportCsv} loading={exporting} style={{ borderRadius: 8, fontWeight: 600 }}>Export (30 days)</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Total volume"
            value={fmtUSD(s.completedUsd ?? 0)}
            icon={ArrowUpRight}
            iconBg="var(--fk-success-soft)"
            iconColor="var(--fk-success)"
            subValue={`≈ ${fmtBDT(s.completedLocal ?? 0)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Pending"
            value={fmtUSD(s.pendingUsd ?? 0)}
            icon={Clock}
            iconBg="var(--fk-warning-soft)"
            iconColor="var(--fk-warning)"
            subValue={`≈ ${fmtBDT(s.pendingLocal ?? 0)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}><KpiCard title="Success rate" value={`${s.successRate ?? 0}%`} icon={CheckCircle} iconBg="var(--fk-info-soft)" iconColor="var(--fk-info)" /></Col>
        <Col xs={24} sm={12} lg={6}><KpiCard title="Total" value={(s.total ?? 0).toLocaleString()} icon={Activity} iconBg="var(--fk-surface-2)" iconColor="var(--fk-text-secondary)" /></Col>
      </Row>

      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <Space size="middle" wrap>
            <Input
              allowClear
              prefix={<Search size={14} style={{ color: 'var(--fk-text-muted)' }} />}
              placeholder="Transaction ID, provider or customer trx ID"
              style={{ width: 320, borderRadius: 8 }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Select value={state} onChange={setState} style={{ width: 180 }}
              options={STATES.map(v => ({ value: v, label: v === 'ALL' ? 'All statuses' : v.replace('_', ' ').toLowerCase().replace(/^./, c => c.toUpperCase()) }))} />
          </Space>
          {(search || state !== 'ALL') && (
            <Button type="text" onClick={() => { setSearch(''); setState('ALL'); }} style={{ fontWeight: 600 }}>Reset</Button>
          )}
        </div>
        {error && <div style={{ padding: '10px 20px', color: 'var(--fk-danger)', fontSize: 13 }}>Couldn't load transactions: {error.message}</div>}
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
