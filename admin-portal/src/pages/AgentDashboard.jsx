import React from 'react';
import { Typography, Space, Row, Col, Card, Statistic, Tag, Progress, Button, List, Avatar } from 'antd';
import { 
  PlusCircle, 
  Users, 
  Wallet, 
  Banknote,
  ArrowRightCircle,
  History as HistoryIcon,
  TrendingUp,
  MapPin,
  CheckCircle2
} from 'lucide-react';
import { StatisticCard } from '@ant-design/pro-components';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';

const { Title, Text } = Typography;

export default function AgentDashboard({ user }) {
  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      {/* Agent Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <Title level={2} style={{ margin: 0, fontWeight: 700, color: 'var(--fk-text-primary)', letterSpacing: '-0.5px' }}>
            Agent Point of Sale
          </Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 15 }}>
            Ready to serve customers at <Text strong color="#3b82f6">Global HQ Branch</Text>.
          </Text>
        </div>
        <Button 
          type="primary" 
          icon={<PlusCircle size={16} />} 
          style={{ background: '#3b82f6', borderColor: '#3b82f6', borderRadius: 8, height: 40 }}
        >
          New Cash-In
        </Button>
      </div>

      {/* Agent KPIs */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <StatisticCard
            className="glass-panel"
            statistic={{
              title: 'Current Float',
              value: 8500.00,
              prefix: '$',
              valueStyle: { color: 'var(--fk-text-primary)', fontWeight: 700 },
            }}
            chart={
              <div style={{ color: 'var(--fk-text-muted)', fontSize: 12 }}>
                Used: $1,500 / $10,000 Limit
                <Progress percent={15} size="small" strokeColor="#3b82f6" />
              </div>
            }
          />
        </Col>
        <Col xs={24} sm={8}>
          <StatisticCard
            className="glass-panel"
            statistic={{
              title: 'Commission Earned',
              value: 425.50,
              prefix: '$',
              valueStyle: { color: '#10b981', fontWeight: 700 },
            }}
            chart={
              <div style={{ color: '#10b981', fontWeight: 600 }}>
                <TrendingUp size={14} /> +$45.00 today
              </div>
            }
          />
        </Col>
        <Col xs={24} sm={8}>
          <StatisticCard
            className="glass-panel"
            statistic={{
              title: 'Today\'s Customers',
              value: 18,
              valueStyle: { color: 'var(--fk-text-primary)', fontWeight: 700 },
            }}
            chart={<div style={{ color: 'var(--fk-text-muted)', fontSize: 12 }}>Serving 3/hr average</div>}
          />
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Card 
            title={<Space><HistoryIcon size={18} /> <Text>Recent Disbursements</Text></Space>} 
            className="glass-panel" 
            style={{ borderRadius: 16 }}
            extra={<Button type="link">View History</Button>}
          >
            <List
              itemLayout="horizontal"
              dataSource={[
                { name: 'John Doe', amount: 500, status: 'COMPLETED', time: '10:45 AM' },
                { name: 'Sarah Connor', amount: 1200, status: 'COMPLETED', time: '09:30 AM' },
                { name: 'Bruce Wayne', amount: 250, status: 'COMPLETED', time: 'Yesterday' },
              ]}
              renderItem={(item) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={<Avatar src={avatarDataUri(item.name)} />}
                    title={<Text strong>{item.name}</Text>}
                    description={item.time}
                  />
                  <div style={{ textAlign: 'right' }}>
                    <Text strong style={{ display: 'block' }}>${item.amount}</Text>
                    <Tag color="success" style={{ fontSize: 10, margin: 0 }}>PAID</Tag>
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card 
            title={<Space><Banknote size={18} /> <Text>Float Top-up Status</Text></Space>} 
            className="glass-panel" 
            style={{ borderRadius: 16 }}
          >
            <div style={{ padding: '24px 0', textAlign: 'center' }}>
              <div style={{ 
                width: 64, height: 64, borderRadius: '50%', background: '#f0fdf4', 
                display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' 
              }}>
                <CheckCircle2 size={32} color="#10b981" />
              </div>
              <Title level={4} style={{ margin: 0 }}>Float is Healthy</Title>
              <Text type="secondary">Next settlement in 4 hours</Text>
              <div style={{ marginTop: 24 }}>
                <Button block type="dashed" icon={<ArrowRightCircle size={14} />}>Request Float Increase</Button>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </Space>
  );
}
