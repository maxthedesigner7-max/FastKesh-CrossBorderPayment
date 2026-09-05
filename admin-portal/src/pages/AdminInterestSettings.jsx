import React, { useState, useEffect } from 'react';
import { 
  Table, Card, Typography, Space, Button, InputNumber, 
  message, Tag, Tabs, Tooltip, Row, Col, Statistic 
} from 'antd';
import { 
  Coins, Percent, Save, RefreshCw, 
  UserCheck, Store, Info, ShieldCheck 
} from 'lucide-react';
import { 
  getMerchantRates, updateMerchantRates, 
  getAgentRates, updateAgentRates 
} from '../api';

const { Title, Text } = Typography;

export default function AdminInterestSettings() {
  const [merchants, setMerchants] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [mRes, aRes] = await Promise.all([getMerchantRates(), getAgentRates()]);
      setMerchants(mRes);
      setAgents(aRes);
    } catch (err) {
      message.error('Failed to load rates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateMerchant = async (record) => {
    setUpdating(record.id);
    try {
      await updateMerchantRates(record.id, {
        commissionRate: record.commissionRate,
        payoutFeeRate: record.payoutFeeRate
      });
      message.success(`Updated rates for ${record.businessName}`);
      fetchData();
    } catch (err) {
      message.error('Update failed');
    } finally {
      setUpdating(null);
    }
  };

  const handleUpdateAgent = async (record) => {
    setUpdating(record.id);
    try {
      await updateAgentRates(record.id, {
        commissionRate: record.commissionRate
      });
      message.success(`Updated rates for ${record.fullName}`);
      fetchData();
    } catch (err) {
      message.error('Update failed');
    } finally {
      setUpdating(null);
    }
  };

  const merchantColumns = [
    {
      title: 'Merchant',
      dataIndex: 'businessName',
      key: 'businessName',
      render: (text) => (
        <Space>
          <Store size={14} color="#64748b" />
          <Text strong>{text}</Text>
        </Space>
      )
    },
    {
      title: 'Transaction Commission (%)',
      dataIndex: 'commissionRate',
      key: 'commissionRate',
      render: (val, record) => (
        <InputNumber
          min={0}
          max={100}
          step={0.01}
          value={val}
          precision={2}
          formatter={value => `${value}%`}
          parser={value => value.replace('%', '')}
          onChange={(v) => {
            const newData = merchants.map(m => m.id === record.id ? { ...m, commissionRate: v } : m);
            setMerchants(newData);
          }}
          style={{ width: 120 }}
        />
      )
    },
    {
      title: 'Payout Fee (%)',
      dataIndex: 'payoutFeeRate',
      key: 'payoutFeeRate',
      render: (val, record) => (
        <InputNumber
          min={0}
          max={10}
          step={0.01}
          value={val}
          precision={2}
          formatter={value => `${value}%`}
          parser={value => value.replace('%', '')}
          onChange={(v) => {
            const newData = merchants.map(m => m.id === record.id ? { ...m, payoutFeeRate: v } : m);
            setMerchants(newData);
          }}
          style={{ width: 120 }}
        />
      )
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Button 
          type="primary" 
          icon={<Save size={14} />} 
          loading={updating === record.id}
          onClick={() => handleUpdateMerchant(record)}
        >
          Save
        </Button>
      )
    }
  ];

  const agentColumns = [
    {
      title: 'Agent',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (text) => (
        <Space>
          <UserCheck size={14} color="#64748b" />
          <Text strong>{text}</Text>
        </Space>
      )
    },
    {
      title: 'Transaction Commission (%)',
      dataIndex: 'commissionRate',
      key: 'commissionRate',
      render: (val, record) => (
        <InputNumber
          min={0}
          max={100}
          step={0.01}
          value={val}
          precision={2}
          formatter={value => `${value}%`}
          parser={value => value.replace('%', '')}
          onChange={(v) => {
            const newData = agents.map(a => a.id === record.id ? { ...a, commissionRate: v } : a);
            setAgents(newData);
          }}
          style={{ width: 140 }}
        />
      )
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Button 
          type="primary" 
          icon={<Save size={14} />} 
          loading={updating === record.id}
          onClick={() => handleUpdateAgent(record)}
        >
          Save
        </Button>
      )
    }
  ];

  return (
    <div className="fk-page">
      <div className="fk-page-header">
        <Row justify="space-between" align="middle">
          <Col>
            <Title level={4} style={{ margin: 0 }}>
              <Space>
                <Percent size={20} color="#00b853" />
                Interest & Commission Control
              </Space>
            </Title>
            <Text type="secondary">Configure how spread and fees are distributed across the network.</Text>
          </Col>
          <Col>
            <Button icon={<RefreshCw size={14} />} onClick={fetchData} loading={loading}>
              Refresh
            </Button>
          </Col>
        </Row>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card variant="borderless" className="fk-stat-card">
            <Statistic 
              title="Global Merchant Split" 
              value="90.0" 
              suffix="%" 
              prefix={<Store size={16} />}
              valueStyle={{ color: '#00b853' }}
            />
            <Text type="secondary" style={{ fontSize: 11 }}>Default percentage of spread earned by merchants.</Text>
          </Card>
        </Col>
        <Col span={8}>
          <Card variant="borderless" className="fk-stat-card">
            <Statistic 
              title="Global Agent Split" 
              value="3.0" 
              suffix="%" 
              prefix={<UserCheck size={16} />}
              valueStyle={{ color: '#f59e0b' }}
            />
            <Text type="secondary" style={{ fontSize: 11 }}>Default percentage of spread earned by agents.</Text>
          </Card>
        </Col>
        <Col span={8}>
          <Card variant="borderless" className="fk-stat-card">
            <Statistic 
              title="Platform Share" 
              value="7.0" 
              suffix="%" 
              prefix={<ShieldCheck size={16} />}
              valueStyle={{ color: '#6366f1' }}
            />
            <Text type="secondary" style={{ fontSize: 11 }}>Remaining spread retained as platform revenue.</Text>
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" styles={{ body: { padding: 0 } }}>
        <Tabs
          defaultActiveKey="merchants"
          style={{ padding: '0 24px' }}
          items={[
            {
              key: 'merchants',
              label: (
                <Space>
                  <Store size={14} />
                  Merchants
                </Space>
              ),
              children: (
                <Table 
                  columns={merchantColumns} 
                  dataSource={merchants} 
                  loading={loading}
                  pagination={false}
                  rowKey="id"
                  style={{ paddingBottom: 24 }}
                />
              )
            },
            {
              key: 'agents',
              label: (
                <Space>
                  <UserCheck size={14} />
                  Agents
                </Space>
              ),
              children: (
                <Table 
                  columns={agentColumns} 
                  dataSource={agents} 
                  loading={loading}
                  pagination={false}
                  rowKey="id"
                  style={{ paddingBottom: 24 }}
                />
              )
            }
          ]}
        />
      </Card>
      
      <div style={{ marginTop: 16 }}>
        <Card variant="borderless" size="small" style={{ background: 'var(--fk-surface-2)' }}>
          <Space align="start">
            <Info size={14} style={{ marginTop: 3, color: 'var(--fk-text-muted)' }} />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Changes to commission and fee rates take effect immediately for all new transactions and payouts. 
              Historical records will remain unchanged to preserve audit integrity.
            </Text>
          </Space>
        </Card>
      </div>
    </div>
  );
}
