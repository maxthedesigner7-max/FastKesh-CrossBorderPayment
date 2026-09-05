import React from 'react';
import { Typography, Space, Row, Col, Card, Statistic, Tag, Progress, Divider, Button } from 'antd';
import { 
  ArrowUpRight, 
  TrendingUp, 
  Globe2, 
  Activity,
  CreditCard,
  Key,
  Download,
  ShieldCheck,
  Zap,
  ExternalLink
} from 'lucide-react';
import { StatisticCard } from '@ant-design/pro-components';
import { fmtUSD, fmtBDT } from '@fastkesh/shared/utils.js';

const { Title, Text } = Typography;

export default function MerchantDashboard({ user }) {

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      {/* Merchant Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <Title level={2} style={{ margin: 0, fontWeight: 700, color: 'var(--fk-text-primary)', letterSpacing: '-0.5px' }}>
            Merchant Command Center
          </Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 15 }}>
            Welcome back, <Text strong color="#10b981">{user?.fullName || 'Partner'}</Text>. Manage your payments and integrations.
          </Text>
        </div>
        <Tag color="blue" style={{ borderRadius: 12, padding: '4px 12px' }}>
          <Space size={4}>
            <Zap size={14} /> API LIVE
          </Space>
        </Tag>
      </div>

      {/* Merchant KPIs */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <StatisticCard
            className="glass-panel"
            statistic={{
              title: 'Available Balance',
              value: 12450.75,
              prefix: '$',
              valueStyle: { color: 'var(--fk-text-primary)', fontWeight: 700 },
            }}
            chart={
              <Button type="link" style={{ padding: 0, color: '#10b981' }}>
                <Space size={4}><Download size={14} /> Request Withdrawal</Space>
              </Button>
            }
          />
        </Col>
        <Col xs={24} sm={8}>
          <StatisticCard
            className="glass-panel"
            statistic={{
              title: 'Operational Volume (24h)',
              value: 482000.00,
              prefix: '৳',
              valueStyle: { color: 'var(--fk-text-primary)', fontWeight: 700 },
            }}
            chart={
              <div style={{ color: '#10b981', fontWeight: 600 }}>
                <ArrowUpRight size={14} /> +8.2% vs yesterday
              </div>
            }
          />
        </Col>
        <Col xs={24} sm={8}>
          <StatisticCard
            className="glass-panel"
            statistic={{
              title: 'Success Rate',
              value: 99.4,
              suffix: '%',
              valueStyle: { color: 'var(--fk-text-primary)', fontWeight: 700 },
            }}
            chart={<Progress percent={99.4} size="small" strokeColor="#10b981" />}
          />
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={16}>
          <Card 
            title="Payment Corridors Activity" 
            className="glass-panel" 
            style={{ borderRadius: 16 }}
            extra={<Button type="link">View All</Button>}
          >
            <Row gutter={[32, 32]} style={{ padding: '16px 0' }}>
              <Col span={12} style={{ textAlign: 'center' }}>
                <div style={{ marginBottom: 12 }}><Text strong>USA ➔ BDT</Text></div>
                <Progress type="circle" percent={100} width={80} strokeColor="#10b981" />
                <div style={{ marginTop: 12 }}><Text type="secondary">৳361,000 Vol</Text></div>
              </Col>
            </Row>
          </Card>
        </Col>
        <Col span={8}>
          <Card title="API Health" className="glass-panel" style={{ borderRadius: 16 }}>
            <Space direction="vertical" size={16} style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Space><ShieldCheck size={16} color="#10b981" /> <Text>Auth Status</Text></Space>
                <Tag color="success">Valid</Tag>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Space><Key size={16} color="#3b82f6" /> <Text>Active Keys</Text></Space>
                <Text strong>2</Text>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Space><Activity size={16} color="#f59e0b" /> <Text>Avg Latency</Text></Space>
                <Text strong>145ms</Text>
              </div>
              <Divider style={{ margin: '8px 0' }} />
              <Button block icon={<ExternalLink size={14} />}>API Documentation</Button>
            </Space>
          </Card>
        </Col>
      </Row>
    </Space>
  );
}
