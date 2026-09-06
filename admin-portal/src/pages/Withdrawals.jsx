import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, Space, Typography, Input, Row, Col, Dropdown, Modal, App } from 'antd';
import { Download, RefreshCw, Filter, ArrowDownLeft, MoreHorizontal, Activity, CheckCircle, Clock, Building2, Coins } from 'lucide-react';
import { KpiCard, StatusBadge, MonoId } from '../components/FKComponents';
import { getWithdrawals, approveWithdrawal, completeWithdrawal, rejectWithdrawal } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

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
      message.error('Failed to sync withdrawal ledger');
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

  // fmtBDT imported from shared utils (consistent ৳ format across all portals)

  const successRate = data.length
    ? ((data.filter(d => d.status === 'COMPLETED').length / data.length) * 100).toFixed(1)
    : 0;

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      render: (id) => <MonoId>{id?.substring(0, 12).toUpperCase()}...</MonoId>,
    },
    {
      title: 'Merchant',
      dataIndex: 'merchantName',
      render: (name) => (
        <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)', fontWeight: 600 }}>{name || '—'}</Text>
      ),
    },
    {
      title: 'Amount (BDT / USD)',
      dataIndex: 'amount',
      render: (amt) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--fk-text-primary)' }}>
            {fmtBDT(amt)}
          </div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 600 }}>
            ≈ {fmtUSD(bdtToUsd(amt))}
          </div>
        </div>
      ),
    },
    {
      title: 'Recipient Name',
      dataIndex: 'accountName',
      render: (name) => (
        <Text style={{ fontSize: 13, color: 'var(--fk-text-primary)', fontWeight: 500 }}>{name || '—'}</Text>
      ),
    },
    {
      title: 'Payment Method',
      dataIndex: 'bankName',
      render: (bank) => {
        const isCrypto = bank?.includes('USDT') || bank?.includes('BTC') || bank?.includes('USDC');
        return (
          <Tag style={{
            background: isCrypto ? 'var(--fk-warning-soft)' : '#eff6ff',
            color: isCrypto ? '#92400e' : '#1d4ed8',
            border: 'none',
            borderRadius: 4,
            fontWeight: 700,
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
      title: 'Account Number',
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
          COMPLETED: { color: 'success', label: 'COMPLETED' },
          APPROVED:  { color: 'warning', label: 'PROCESSING' },
          PENDING:   { color: 'processing', label: 'PENDING' },
          REJECTED:  { color: 'error', label: 'REJECTED' },
        };
        const s = map[status] || { color: 'default', label: status };
        return <Tag color={s.color} style={{ borderRadius: 4, fontWeight: 700 }}>{s.label}</Tag>;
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
            label: 'Approve (Reserve Swap)',
            icon: <CheckCircle size={14} />,
            onClick: async () => {
              try {
                await approveWithdrawal(record.id);
                message.success('Withdrawal approved and reverse swap completed');
                load();
              } catch (e) {
                message.error(e.message);
              }
            }
          },
          record.status === 'APPROVED' && {
            key: 'complete',
            label: 'Mark Completed',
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
            label: 'Reject Withdrawal',
            danger: true,
            icon: <MoreHorizontal size={14} />,
            onClick: () => {
              Modal.confirm({
                title: 'Reject Withdrawal',
                content: 'Are you sure you want to reject this request?',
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
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 20 }}>
            Withdrawal Ledger
          </Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
            Complete audit trail of all merchant payouts to end-customers.
          </Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={load} loading={loading} style={{ borderRadius: 6, fontWeight: 600 }}>
            Refresh
          </Button>
          <Button icon={<Download size={14} />} style={{ borderRadius: 6, fontWeight: 600 }}>
            Download XLSX
          </Button>
        </Space>
      </div>

      {/* ── KPIs ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Total Dispatched</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtBDT(totalDispatched)}</span>
                <span style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(totalDispatched))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ArrowDownLeft size={20} color="#6366f1" />
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Pending Review</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtBDT(pendingAmount)}</span>
                <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(pendingAmount))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={20} color="var(--fk-warning)" />
            </div>
          </div>
        </Col>
        <Col span={6}>
          <KpiCard
            title="Success Rate"
            value={`${successRate}%`}
            icon={CheckCircle}
            iconBg="#eff6ff"
            iconColor="var(--fk-info)"
          />
        </Col>
        <Col span={6}>
          <KpiCard
            title="Total Count"
            value={data.length}
            icon={Activity}
            iconBg="var(--fk-surface-2)"
            iconColor="#64748b"
          />
        </Col>
      </Row>

      {/* ── Table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space size="middle">
            <Input
              placeholder="Recipient name or account"
              style={{ width: 220, borderRadius: 6 }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Input placeholder="Merchant name" style={{ width: 200, borderRadius: 6 }} />
            <Input placeholder="Withdrawal ID" style={{ width: 200, borderRadius: 6 }} />
          </Space>
          <Space>
            <Button type="primary" style={{ background: 'var(--fk-info)', borderRadius: 4, fontWeight: 600 }}>Apply</Button>
            <Button type="text" style={{ fontWeight: 600 }}>Reset</Button>
          </Space>
        </div>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
          <Space>
            <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px' }} icon={<Filter size={10} />}>Payment Method</Button>
            <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px' }}>Status</Button>
            <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px' }}>Date</Button>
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
