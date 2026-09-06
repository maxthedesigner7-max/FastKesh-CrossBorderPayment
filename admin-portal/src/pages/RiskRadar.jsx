import React, { useEffect, useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Button, Card, Statistic, Badge, App } from 'antd';
import { ShieldAlert, ShieldCheck, Activity, Search, RefreshCw, AlertTriangle, Eye, ShieldOff, Filter } from 'lucide-react';
import { getRiskAlerts } from '../api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

export default function RiskRadar() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await getRiskAlerts();
      setAlerts(Array.isArray(res) ? res : []);
    } catch (e) {
      message.error('Failed to load risk alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
    const interval = setInterval(loadAlerts, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  const getRiskColor = (score) => {
    if (score >= 80) return 'var(--fk-danger)'; // Critical
    if (score >= 50) return 'var(--fk-warning)'; // Medium
    return 'var(--fk-info)'; // Low
  };

  const columns = [
    {
      title: 'TXN ID',
      dataIndex: 'transactionId',
      key: 'transactionId',
      render: (id) => <Text code style={{ fontSize: 11 }}>{id}</Text>
    },
    {
      title: 'RISK SCORE',
      dataIndex: 'riskScore',
      key: 'riskScore',
      sorter: (a, b) => a.riskScore - b.riskScore,
      render: (score) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
           <Badge color={getRiskColor(score)} />
           <span style={{ fontWeight: 800, fontSize: 16, color: getRiskColor(score) }}>{score}</span>
        </div>
      )
    },
    {
      title: 'REASONS',
      dataIndex: 'reasons',
      key: 'reasons',
      render: (reasons) => (
        <Space wrap>
          {reasons?.split(', ').map(r => (
            <Tag color="error" style={{ borderRadius: 6, fontSize: 10, fontWeight: 700 }}>{r.split(':')[0]}</Tag>
          ))}
        </Space>
      )
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color = 'processing';
        if (status === 'DISMISSED') color = 'default';
        if (status === 'BLOCKED') color = 'error';
        if (status === 'INVESTIGATING') color = 'warning';
        return <Tag color={color} style={{ fontWeight: 700 }}>{status}</Tag>;
      }
    },
    {
      title: 'DETECTED',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{dayjs(date).fromNow()}</Text>
    },
    {
      title: '',
      align: 'right',
      render: () => (
        <Space>
           <Button size="small" icon={<Eye size={12} />} style={{ borderRadius: 6 }}>Investigate</Button>
           <Button size="small" type="text" danger style={{ fontWeight: 600 }}>Block</Button>
        </Space>
      )
    }
  ];

  const highRiskCount = alerts.filter(a => a.riskScore >= 80).length;

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <ShieldAlert size={24} color="var(--fk-danger)" /> Risk Radar
          </Title>
          <Text style={{ color: 'var(--fk-text-muted)' }}>Automated fraud detection and real-time transaction monitoring.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={loadAlerts} loading={loading}>Refresh Radar</Button>
          <Button type="primary" danger icon={<ShieldOff size={14} />}>Block Network</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card className="fk-card">
            <Statistic 
              title="Critical Alerts" 
              value={highRiskCount} 
              valueStyle={{ color: 'var(--fk-danger)', fontWeight: 800 }}
              prefix={<AlertTriangle size={18} />} 
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="fk-card">
            <Statistic 
              title="Avg Risk Score" 
              value={alerts.length > 0 ? Math.round(alerts.reduce((acc, a) => acc + a.riskScore, 0) / alerts.length) : 0} 
              valueStyle={{ fontWeight: 800 }}
              prefix={<Activity size={18} />} 
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="fk-card">
            <Statistic 
              title="Active Nodes" 
              value={12} 
              valueStyle={{ fontWeight: 800, color: 'var(--fk-success)' }}
              prefix={<ShieldCheck size={18} />} 
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="fk-card">
            <Statistic 
              title="Safety Level" 
              value="SECURE" 
              valueStyle={{ fontWeight: 800, color: 'var(--fk-info)' }}
            />
          </Card>
        </Col>
      </Row>

      <div className="fk-card" style={{ padding: 0 }}>
         <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 700, color: 'var(--fk-text-primary)' }}>Live Alerts Stream</div>
            <Space>
               <Button size="small" icon={<Filter size={12} />}>Filter</Button>
            </Space>
         </div>
         <Table 
           dataSource={alerts} 
           columns={columns} 
           loading={loading} 
           pagination={{ pageSize: 10 }}
           rowKey="id"
           size="middle"
           locale={{ emptyText: <div style={{ padding: 40, color: 'var(--fk-text-muted)' }}>No threats detected in the last 24 hours.</div> }}
         />
      </div>
    </div>
  );
}
