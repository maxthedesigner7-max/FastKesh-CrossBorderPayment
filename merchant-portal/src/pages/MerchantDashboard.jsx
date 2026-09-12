import React, { useCallback, useEffect } from 'react';
import useAsyncData from '@fastkesh/shared/useAsyncData.js';
import { Space, Row, Col, Tag, Button, Avatar, App, Table, Typography, Spin } from 'antd';
import {
  Wallet, Banknote, TrendingUp, CheckCircle,
  ArrowDownLeft, ArrowUpRight, UserCheck, CreditCard, RefreshCw,
} from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { getDashboard, getTransactions, getWithdrawals } from '../api';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import { fmtBDT, usdToBdt, fmt } from '@fastkesh/shared/utils.js';

dayjs.extend(relativeTime);

const { Text } = Typography;

export default function MerchantDashboard() {
  const { message } = App.useApp();

  // Only the five rows each panel shows — these calls used to pull the
  // merchant's entire payment and payout history on every refresh.
  const fetchDashboard = useCallback(async () => {
    const [dashboard, transactions, withdrawalsData] = await Promise.all([
      getDashboard(), getTransactions({ size: 5 }), getWithdrawals({ size: 5 }),
    ]);
    return { ...dashboard, txns: transactions?.items ?? [], withdrawals: withdrawalsData?.items ?? [] };
  }, []);
  const onDashError = useCallback(() => message.error("Couldn't load your dashboard"), [message]);
  const { data, loading, reload: loadData } = useAsyncData(fetchDashboard, { onError: onDashError });
  const txns = data?.txns ?? [];
  const withdrawals = data?.withdrawals ?? [];

  useEffect(() => {
    const id = setInterval(loadData, 60000);
    return () => clearInterval(id);
  }, [loadData]);

  if (loading && !data) {
    return (
      <div style={{ padding: '100px 0', textAlign: 'center' }}>
        <Spin size="large" />
        <div style={{ marginTop: 16, color: 'var(--fk-text-muted)' }}>Loading your dashboard…</div>
      </div>
    );
  }

  const columns = [
    {
      title: 'Recipient',
      dataIndex: 'recipientName',
      render: (t) => (
        <Space>
          <Avatar size={32} shape="square" src={avatarDataUri(t || 'X')} style={{ borderRadius: 8 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{t || 'External account'}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>Local settlement</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'Reference',
      dataIndex: 'externalId',
      render: (v) => <Text copyable style={{ fontSize: 12, fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-secondary)' }}>{v?.slice(0, 12)}</Text>,
    },
    {
      title: 'Amount',
      dataIndex: 'usdAmount',
      align: 'right',
      render: (v, record) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>${fmt(v)}</div>
          <div style={{ fontSize: 10.5, color: 'var(--fk-text-muted)' }}>≈ ৳{fmt(record.localAmount)}</div>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'state',
      render: (s) => <Tag color={s === 'COMPLETED' ? 'success' : 'processing'}>{s}</Tag>,
    },
  ];

  const wColumns = [
    {
      title: 'Method',
      dataIndex: 'method',
      render: (m) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--fk-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CreditCard size={14} color="var(--fk-text-muted)" />
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{m || 'Bank transfer'}</span>
        </div>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      align: 'right',
      render: (v) => <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>${fmt(v)}</span>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s) => <Tag color={s === 'APPROVED' ? 'success' : 'warning'}>{s}</Tag>,
    },
  ];

  const tiles = [
    {
      label: 'Available settlement', accent: 'var(--fk-info)',
      value: `$${fmt(data?.availableBalance)}`, sub: `≈ ${fmtBDT(usdToBdt(data?.availableBalance))}`,
      icon: Wallet,
    },
    {
      label: 'Total earnings', accent: 'var(--fk-success)',
      value: `$${fmt(data?.totalEarnings)}`, sub: `≈ ${fmtBDT(usdToBdt(data?.totalEarnings))}`,
      icon: TrendingUp,
    },
    {
      label: 'Customer payouts', accent: 'var(--fk-warning)',
      value: `$${fmt(data?.totalWithdrawals)}`, sub: `≈ ${fmtBDT(usdToBdt(data?.totalWithdrawals))}`,
      icon: Banknote,
    },
    {
      label: 'Successful deposits', accent: 'var(--fk-primary)',
      value: `${data?.successfulTransactions || 0}`,
      sub: `${data?.successRate != null ? `${Number(data.successRate).toFixed(1)}% success` : 'completed payments'}`,
      icon: CheckCircle,
    },
  ];

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }} className="fade-in">
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4, flexWrap: 'wrap' }}>
            <h1 className="fk-page-title" style={{ margin: 0 }}>Dashboard</h1>
            {data?.kycStatus === 'VERIFIED' && (
              <Tag color="success" icon={<UserCheck size={12} />}>KYC verified</Tag>
            )}
          </div>
          <p className="fk-page-subtitle" style={{ margin: 0 }}>
            Payouts and settlement for <span style={{ color: 'var(--fk-text-primary)', fontWeight: 500 }}>{data?.businessName || 'your business'}</span>
          </p>
        </div>
        <Button icon={<RefreshCw size={14} />} onClick={loadData}>Refresh</Button>
      </div>

      <Row gutter={[16, 16]}>
        {tiles.map((t) => (
          <Col xs={24} sm={12} lg={6} key={t.label}>
            <div className="fk-kpi-card" style={{ padding: 20, height: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `color-mix(in srgb, ${t.accent} 12%, transparent)` }}>
                  <t.icon size={16} color={t.accent} />
                </div>
                <span className="fk-kpi-label">{t.label}</span>
              </div>
              <div className="fk-kpi-value">{t.value}</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginTop: 4 }}>{t.sub}</div>
            </div>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="fk-card-header">
              <div className="fk-card-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <ArrowDownLeft size={15} color="var(--fk-success)" /> Recent customer deposits
              </div>
            </div>
            <Table
              dataSource={txns} columns={columns} pagination={false} size="middle" rowKey="id"
              locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center', color: 'var(--fk-text-muted)' }}>No customer deposits yet.</div> }}
            />
          </div>
        </Col>

        <Col xs={24} lg={10}>
          <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="fk-card-header">
              <div className="fk-card-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <ArrowUpRight size={15} color="var(--fk-danger)" /> Recent customer withdrawals
              </div>
            </div>
            <Table
              dataSource={withdrawals} columns={wColumns} pagination={false} size="middle" rowKey="id"
              locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center', color: 'var(--fk-text-muted)' }}>No customer withdrawals yet.</div> }}
            />
          </div>
        </Col>
      </Row>
    </Space>
  );
}
