import React, { useCallback, useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, History, Download, ArrowUpRight, Wallet } from 'lucide-react';
import { KpiCard } from '../components/FKComponents';
import { getEarnings } from '../api';
import { fmtUSD, fmtBDT, usdToBdt } from '@fastkesh/shared/utils.js';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import dayjs from 'dayjs';

const { Text } = Typography;

export default function Earnings() {
  const navigate = useNavigate();
  const [data, setData] = useState({ totalEarned: 0, todayEarned: 0, totalSwaps: 0 });

  // The endpoint returns the totals alongside one page of commission history:
  // keep the totals, hand the page to the table.
  const fetchHistory = useCallback(async (params) => {
    const res = await getEarnings(params);
    setData({
      totalEarned: res?.totalEarned ?? 0,
      todayEarned: res?.todayEarned ?? 0,
      totalSwaps: res?.totalSwaps ?? 0,
    });
    return res?.history ?? { items: [], total: 0 };
  }, []);

  const { rows, loading, pagination } = useServerTable(fetchHistory, { pageSize: 10 });

  const columns = [
    {
      title: 'Reference',
      dataIndex: 'transactionId',
      key: 'transactionId',
      render: (id) => <Text code style={{ fontSize: 11 }}>{id.split('-')[0]}</Text>
    },
    {
      title: 'Earned',
      dataIndex: 'amount',
      key: 'amount',
      render: (amt) => (
        <div>
          <div style={{ color: 'var(--fk-success)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>+{fmtUSD(amt)}</div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 600 }}>≈ {fmtBDT(usdToBdt(amt))}</div>
        </div>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => <Tag color="success" style={{ fontWeight: 600 }}>{status}</Tag>
    },
    {
      title: 'Time',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{dayjs(date).format('MMM D, HH:mm')}</Text>
    }
  ];

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Earnings</h1>
          <div style={{ fontSize: 13, color: 'var(--fk-text-muted)', marginTop: 4 }}>Your commission earnings over time.</div>
        </div>
        <Space>
          <Button icon={<Download size={14} />} onClick={() => navigate('/reports')}>Export</Button>
          <Button type="primary" onClick={() => navigate('/withdrawals')}>Request payout</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <KpiCard
            title="Total earnings"
            value={fmtUSD(data.totalEarned)}
            icon={Wallet}
            iconColor="var(--fk-success)"
            iconBg="var(--fk-success-soft)"
            subValue={`≈ ${fmtBDT(usdToBdt(data.totalEarned))}`}
          />
        </Col>
        <Col xs={24} sm={8}>
          <KpiCard
            title="Today"
            value={fmtUSD(data.todayEarned)}
            icon={TrendingUp}
            iconColor="var(--fk-info)"
            iconBg="var(--fk-info-soft)"
            subValue={`≈ ${fmtBDT(usdToBdt(data.todayEarned))}`}
          />
        </Col>
        <Col xs={24} sm={8}>
          <KpiCard
            title="Completed swaps"
            value={data.totalSwaps}
            icon={ArrowUpRight}
            iconColor="var(--fk-primary)"
            iconBg="var(--fk-primary-soft)"
            subValue="all corridors"
          />
        </Col>
      </Row>

      <div className="fk-card" style={{ padding: 0 }}>
         <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
               <History size={16} /> Recent commissions
            </div>
            <span style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600 }}>
              {(pagination.total || 0).toLocaleString()} commission{pagination.total === 1 ? '' : 's'}
            </span>
         </div>
         <Table
           dataSource={rows}
           columns={columns}
           loading={loading}
           pagination={pagination}
           rowKey="id"
           size="middle"
         />
      </div>
    </div>
  );
}
