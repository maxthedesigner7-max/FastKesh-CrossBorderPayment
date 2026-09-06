import React, { useEffect, useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Button, App } from 'antd';
import { TrendingUp, History, Download, Filter, ArrowUpRight, Wallet } from 'lucide-react';
import { KpiCard } from '../components/FKComponents';
import { getEarnings } from '../api';
import { fmtUSD, fmtBDT, usdToBdt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text } = Typography;

export default function Earnings() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    totalEarned: 0,
    todayEarned: 0,
    totalSwaps: 0,
    history: []
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getEarnings();
      setData(res);
    } catch (e) {
      message.error("Couldn't load your earnings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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
          <Button icon={<Download size={14} />}>Export</Button>
          <Button type="primary">Request payout</Button>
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
            <Button size="small" icon={<Filter size={12} />}>Filter</Button>
         </div>
         <Table
           dataSource={data.history}
           columns={columns}
           loading={loading}
           pagination={{ pageSize: 10 }}
           rowKey="id"
           size="middle"
         />
      </div>
    </div>
  );
}
