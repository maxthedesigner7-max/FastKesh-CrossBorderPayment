import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, Space, Typography, Input, Row, Col, Dropdown, Modal, App } from 'antd';
import { Download, RefreshCw, Filter, ArrowDownLeft, MoreHorizontal, Activity, CheckCircle, Clock, Building2, Coins } from 'lucide-react';
import { KpiCard, MonoId } from '../components/FKComponents';
import { getWithdrawals, approveWithdrawal, completeWithdrawal, rejectWithdrawal } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text } = Typography;

export default function Withdrawals() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await getWithdrawals();
      setData(Array.isArray(res) ? res : []);
    } catch {
      message.error("Couldn't load withdrawals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredData = data.filter(d =>
    d.id?.toLowerCase().includes(search.toLowerCase()) ||
    d.accountName?.toLowerCase().includes(search.toLowerCase()) ||
    d.accountNumber?.toLowerCase().includes(search.toLowerCase()) ||
    d.merchantName?.toLowerCase().includes(search.toLowerCase())
  );

  const totalDispatched = data.reduce((acc, curr) =>
    acc + (curr.status === 'COMPLETED' ? (parseFloat(curr.amount) || 0) : 0), 0);

  const pendingAmount = data.reduce((acc, curr) =>
    acc + ((curr.status === 'PENDING' || curr.status === 'APPROVED') ? (parseFloat(curr.amount) || 0) : 0), 0);

  const successRate = data.length
    ? ((data.filter(d => d.status === 'COMPLETED').length / data.length) * 100).toFixed(1)
    : 0;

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
          <Button icon={<Download size={14} />} style={{ borderRadius: 8 }}>
            Export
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
            value={data.length}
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
              placeholder="Recipient name or account"
              style={{ width: 220, borderRadius: 8 }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Input placeholder="Merchant name" style={{ width: 200, borderRadius: 8 }} />
            <Input placeholder="Withdrawal ID" style={{ width: 200, borderRadius: 8 }} />
          </Space>
          <Space>
            <Button type="primary" style={{ borderRadius: 8, fontWeight: 600 }}>Apply</Button>
            <Button type="text" style={{ fontWeight: 600 }}>Reset</Button>
          </Space>
        </div>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
          <Space>
            <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }} icon={<Filter size={10} />}>Payment method</Button>
            <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }}>Status</Button>
            <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }}>Date</Button>
            <Button type="link" size="small" style={{ fontSize: 12 }}>More filters</Button>
          </Space>
        </div>
        <Table
          columns={columns}
          dataSource={filteredData}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 12 }}
          size="small"
          scroll={{ x: 'max-content' }}
        />
      </div>
    </div>
  );
}
