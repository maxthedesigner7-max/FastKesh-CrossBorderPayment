import React, { useEffect, useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Button, Card, Statistic, Badge, App } from 'antd';
import { ShieldAlert, Activity, RefreshCw, AlertTriangle, Eye, ShieldOff, Filter } from 'lucide-react';
import { getRiskAlerts } from '../api';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);   // .fromNow() in the alerts table

const { Text } = Typography;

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
      message.error("Couldn't load risk alerts");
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
      title: 'Transaction',
      dataIndex: 'transactionId',
      key: 'transactionId',
      render: (id) => <Text code style={{ fontSize: 11 }}>{id}</Text>
    },
    {
      title: 'Risk score',
      dataIndex: 'riskScore',
      key: 'riskScore',
      sorter: (a, b) => a.riskScore - b.riskScore,
      render: (score) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
           <Badge color={getRiskColor(score)} />
           <span style={{ fontWeight: 700, fontSize: 16, color: getRiskColor(score), fontVariantNumeric: 'tabular-nums' }}>{score}</span>
        </div>
      )
    },
    {
      title: 'Reasons',
      dataIndex: 'reasons',
      key: 'reasons',
      render: (reasons) => (
        <Space wrap>
          {reasons?.split(', ').map(r => (
            <Tag key={r} color="error" style={{ borderRadius: 6, fontSize: 10, fontWeight: 600 }}>{r.split(':')[0]}</Tag>
          ))}
        </Space>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color = 'processing';
        if (status === 'DISMISSED') color = 'default';
        if (status === 'BLOCKED') color = 'error';
        if (status === 'INVESTIGATING') color = 'warning';
        return <Tag color={color} style={{ fontWeight: 600 }}>{status}</Tag>;
      }
    },
    {
      title: 'Detected',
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
  const investigatingCount = alerts.filter(a => a.status === 'INVESTIGATING').length;
  const blockedCount = alerts.filter(a => a.status === 'BLOCKED').length;
  const avgScore = alerts.length > 0 ? Math.round(alerts.reduce((acc, a) => acc + a.riskScore, 0) / alerts.length) : 0;

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Risk radar</h1>
          <Text style={{ color: 'var(--fk-text-muted)' }}>Automated fraud scoring on recent transactions.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={loadAlerts} loading={loading}>Refresh</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="fk-card">
            <Statistic
              title="Critical"
              value={highRiskCount}
              valueStyle={{ color: 'var(--fk-danger)', fontWeight: 700 }}
              prefix={<AlertTriangle size={18} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="fk-card">
            <Statistic
              title="Avg. score"
              value={avgScore}
              valueStyle={{ fontWeight: 700 }}
              prefix={<Activity size={18} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="fk-card">
            <Statistic
              title="Investigating"
              value={investigatingCount}
              valueStyle={{ fontWeight: 700, color: 'var(--fk-warning)' }}
              prefix={<Activity size={18} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="fk-card">
            <Statistic
              title="Blocked"
              value={blockedCount}
              valueStyle={{ fontWeight: 700, color: 'var(--fk-danger)' }}
              prefix={<ShieldOff size={18} />}
            />
          </Card>
        </Col>
      </Row>

      <div className="fk-card" style={{ padding: 0 }}>
         <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)' }}>Alerts</div>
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
           locale={{ emptyText: <div style={{ padding: 40, color: 'var(--fk-text-muted)' }}>No alerts in the last 24 hours.</div> }}
         />
      </div>
    </div>
  );
}
