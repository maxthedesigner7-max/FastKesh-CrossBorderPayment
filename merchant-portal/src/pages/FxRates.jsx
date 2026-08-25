import React, { useState, useEffect } from 'react';
import { 
  ProList, 
  ModalForm, 
  ProFormDigit
} from '@ant-design/pro-components';
import { 
  Coins, 
  TrendingUp, 
  Edit3, 
  DollarSign, 
  ArrowRight
} from 'lucide-react';
import { Button, Tag, Space , App, Typography, Card, Row, Col, Statistic } from 'antd';
import { getFxRates, updateFxRate } from '../api';

const { Text, Title } = Typography;

const CCY_INFO = {
  BDT: { flag: '🇧🇩', name: 'Bangladeshi Taka', method: 'bKash' },
};

export default function FxRates() {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    getFxRates().then(setRates).finally(() => setLoading(false));
  };
  useEffect(load, []);

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      <div style={{ marginBottom: 8 }}>
        <Title level={2} style={{ margin: 0 }}>FX Rate Manager</Title>
        <Text type="secondary">Global currency pairs and spread configuration</Text>
      </div>

      <ProList
        loading={loading}
        dataSource={rates.filter(r => r.currency === 'BDT')}
        rowKey="currency"
        grid={{ gutter: 24, column: 1 }}
        renderItem={(item) => {
          const info = CCY_INFO[item.currency] || { flag: '🌐', name: item.currency, method: '' };
          const effective = (parseFloat(item.baseRate) + parseFloat(item.spread)).toFixed(4);

          return (
            <Card className="glass-panel" style={{ marginBottom: 16 }}>
              <Row align="middle" gutter={24}>
                <Col span={6}>
                  <Space size={16}>
                    <div style={{ fontSize: 40 }}>{info.flag}</div>
                    <div>
                      <Title level={4} style={{ margin: 0 }}>{item.currency}</Title>
                      <Text type="secondary">{info.name}</Text>
                    </div>
                  </Space>
                </Col>
                
                <Col span={4}>
                  <Statistic title="Base Rate" value={item.baseRate} precision={4} />
                </Col>
                
                <Col span={4}>
                  <Statistic title="Spread (USD)" value={item.spread} precision={4} valueStyle={{ color: '#f59e0b' }} />
                </Col>

                <Col span={4}>
                  <Statistic 
                    title="Effective Rate" 
                    value={effective} 
                    precision={4} 
                    valueStyle={{ color: '#10b981', fontWeight: 700 }} 
                  />
                </Col>

                <Col span={4}>
                  <div style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)' }}>
                    <Text type="secondary" style={{ fontSize: 11 }}>PREVIEW: $100 USD →</Text>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#10b981' }}>
                      {(100 * parseFloat(effective)).toFixed(0)} {item.currency}
                    </div>
                  </div>
                </Col>

                <Col span={2} style={{ textAlign: 'right' }}>
                  <ModalForm
                    title={`Adjust Rates: ${item.currency}`}
                    trigger={
                      <Button icon={<Edit3 size={14} />} type="link">Edit</Button>
                    }
                    initialValues={{
                      baseRate: item.baseRate,
                      spread: item.spread
                    }}
                    onFinish={async (values) => {
                      await updateFxRate(item.currency, values);
                      msg.success(`${item.currency} rates updated`);
                      load();
                      return true;
                    }}
                  >
                    <ProFormDigit
                      name="baseRate"
                      label="Base Market Rate"
                      fieldProps={{ step: 0.0001 }}
                      rules={[{ required: true }]}
                    />
                    <ProFormDigit
                      name="spread"
                      label="Spread (USD per $1.00)"
                      fieldProps={{ step: 0.0001 }}
                      rules={[{ required: true }]}
                    />
                  </ModalForm>
                </Col>
              </Row>
            </Card>
          );
        }}
      />
    </Space>
  );
}
