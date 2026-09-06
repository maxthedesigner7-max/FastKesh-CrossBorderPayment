import React, { useEffect, useState } from 'react';
import { Typography, Space, Row, Col, Table, Card, Statistic, Tag, Button, List, Progress, App } from 'antd';
import { DollarSign, TrendingUp, History, Download, Filter, ArrowUpRight, Wallet, PieChart } from 'lucide-react';
import { getEarnings } from '../api';
import { fmtUSD, fmtBDT, usdToBdt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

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
      message.error('Failed to load earnings data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const columns = [
    {
      title: 'TXN REF',
      dataIndex: 'transactionId',
      key: 'transactionId',
      render: (id) => <Text code style={{ fontSize: 11 }}>{id.split('-')[0]}</Text>
    },
    {
      title: 'EARNED',
      dataIndex: 'amount',
      key: 'amount',
      render: (amt) => (
        <div>
          <div style={{ color: 'var(--fk-success)', fontWeight: 800 }}>+{fmtUSD(amt)}</div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 600 }}>≈ {fmtBDT(usdToBdt(amt))}</div>
        </div>
      )
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      key: 'status',
      render: (status) => <Tag color="success" style={{ fontWeight: 700 }}>{status}</Tag>
    },
    {
      title: 'TIME',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{dayjs(date).format('MMM D, HH:mm')}</Text>
    }
  ];

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Wallet size={24} color="var(--fk-success)" /> Earnings Hub
          </Title>
          <Text style={{ color: 'var(--fk-text-muted)' }}>Track your commissions and financial performance.</Text>
        </div>
        <Space>
          <Button icon={<Download size={14} />}>Export Report</Button>
          <Button type="primary">Request Payout</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card className="fk-card" style={{ background: 'linear-gradient(135deg, var(--fk-success) 0%, #008f40 100%)', border: 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
               <Statistic 
                title={<span style={{ color: 'rgba(255,255,255,0.8)' }}>Total Earnings</span>} 
                value={data.totalEarned} 
                precision={4}
                valueStyle={{ color: '#ffffff', fontWeight: 800, fontSize: 28 }}
                prefix={<span style={{ color: 'rgba(255,255,255,0.6)', marginRight: 4 }}>$</span>} 
               />
               <div style={{ textAlign: 'right' }}>
                 <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>BDT_VALUATION</div>
                 <div style={{ color: '#fff', fontSize: 16, fontWeight: 800 }}>{fmtBDT(usdToBdt(data.totalEarned))}</div>
               </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,0.9)', fontSize: 12 }}>
               <TrendingUp size={14} />
               <span>+12.5% from last month</span>
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card className="fk-card">
            <Statistic 
              title="Today's Performance" 
              value={data.todayEarned} 
              precision={4}
              valueStyle={{ color: 'var(--fk-text-primary)', fontWeight: 800 }}
              prefix={<span style={{ color: 'var(--fk-text-muted)', marginRight: 4 }}>$</span>} 
            />
            <div style={{ marginTop: 8 }}>
               <Text type="secondary" style={{ fontSize: 12 }}>Monthly Target: $500.00</Text>
               <Progress percent={Math.round((data.totalEarned / 500) * 100)} size="small" status="active" strokeColor="var(--fk-success)" />
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card className="fk-card">
            <Statistic 
              title="Total Swaps" 
              value={data.totalSwaps} 
              valueStyle={{ color: 'var(--fk-text-primary)', fontWeight: 800 }}
              suffix={<ArrowUpRight size={18} color="#94a3b8" />}
            />
             <div style={{ marginTop: 12, fontSize: 12, color: 'var(--fk-text-muted)' }}>
                Across all supported corridors
             </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={16}>
          <div className="fk-card" style={{ padding: 0 }}>
             <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 700, color: 'var(--fk-text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                   <History size={16} /> Recent Commissions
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
        </Col>
        <Col span={8}>
           <Card className="fk-card" title={<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><PieChart size={16} /> Corridor Split</div>}>
              <List
                size="small"
                dataSource={[
                  { label: 'USD → BDT', value: 65, color: 'var(--fk-success)' },
                  { label: 'USD → INR', value: 20, color: 'var(--fk-info)' },
                  { label: 'USD → PKR', value: 15, color: 'var(--fk-warning)' },
                ]}
                renderItem={item => (
                  <List.Item style={{ padding: '12px 0' }}>
                    <div style={{ width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text strong style={{ fontSize: 12 }}>{item.label}</Text>
                        <Text style={{ fontSize: 12 }}>{item.value}%</Text>
                      </div>
                      <Progress percent={item.value} showInfo={false} strokeColor={item.color} size={[300, 6]} />
                    </div>
                  </List.Item>
                )}
              />
           </Card>

           <Card className="fk-card" style={{ marginTop: 16 }}>
              <div style={{ textAlign: 'center', padding: '12px 0' }}>
                 <DollarSign size={32} color="var(--fk-success)" style={{ marginBottom: 12 }} />
                 <Title level={4} style={{ margin: 0 }}>Instant Payouts</Title>
                 <Text type="secondary" style={{ fontSize: 12 }}>Settled daily at 00:00 UTC</Text>
                 <Button block type="primary" ghost style={{ marginTop: 16, borderRadius: 8 }}>View Settlement Log</Button>
              </div>
           </Card>
        </Col>
      </Row>
    </div>
  );
}
