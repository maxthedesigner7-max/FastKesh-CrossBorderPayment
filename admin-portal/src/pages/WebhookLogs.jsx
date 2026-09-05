import React, { useState, useEffect } from 'react';
import { Table, Tag, Button, Input, Space, Typography, Card, Badge, Drawer, Select, App } from 'antd';
import { 
  Terminal, 
  RefreshCw, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle, 
  Clock,
  Filter,
  Search,
  Code
} from 'lucide-react';
import dayjs from 'dayjs';

import { getWebhookLogs } from '../api';

const { Title, Text } = Typography;
const { Option } = Select;

export default function AdminWebhookLogs() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await getWebhookLogs();
      setLogs(data);
    } catch (e) {
      message.error('Failed to load global audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const columns = [
    {
      title: 'MERCHANT ID',
      dataIndex: 'merchantId',
      render: (m) => <Text strong style={{ fontSize: 13, color: 'var(--fk-primary)' }}>{(m || 'unknown').toString().toUpperCase()}</Text>
    },
    {
      title: 'EVENT',
      dataIndex: 'eventType',
      render: (t) => <Tag color="blue" style={{ borderRadius: 4, fontWeight: 700 }}>{(t || 'event').toUpperCase()}</Tag>
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      render: (s) => {
        let color = 'default';
        if (s === 'DELIVERED') color = 'success';
        if (s === 'RETRYING') color = 'warning';
        if (s === 'FAILED') color = 'error';
        return <Tag color={color} style={{ fontWeight: 800 }}>{s}</Tag>;
      }
    },
    {
      title: 'ATTEMPTS',
      dataIndex: 'attempts',
      align: 'center',
      render: (v) => <Badge count={v} color={v > 1 ? '#f59e0b' : '#10b981'} />
    },
    {
      title: 'TIMESTAMP',
      dataIndex: 'createdAt',
      render: (v) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{v ? dayjs(v).format('HH:mm:ss') : '—'}</Text>
    },
    {
      title: '',
      key: 'action',
      render: (_, record) => (
        <Button 
          type="text" 
          icon={<ChevronRight size={16} />} 
          onClick={() => setSelectedLog(record)}
        />
      )
    }
  ];

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <Title level={2} style={{ fontWeight: 900, color: 'var(--fk-text-primary)', margin: 0 }}>Global Webhook Audit</Title>
          <Text style={{ color: 'var(--fk-text-muted)' }}>Network-wide monitoring of all merchant notification signals.</Text>
        </div>
        <Space>
          <Select defaultValue="all" style={{ width: 150 }}>
            <Option value="all">All Merchants</Option>
            <Option value="active">Active Errors</Option>
          </Select>
          <Button icon={<RefreshCw size={14} />} style={{ fontWeight: 700, borderRadius: 8 }}>Refresh Data</Button>
        </Space>
      </div>

      <div className="fk-card" style={{ padding: 0 }}>
        <Table 
          columns={columns} 
          dataSource={logs} 
          pagination={{ pageSize: 10 }} 
          rowKey="id"
          size="middle"
        />
      </div>

      <Drawer
        title={<span style={{ fontWeight: 800 }}>Signal Trace: {selectedLog?.id}</span>}
        width={500}
        onClose={() => setSelectedLog(null)}
        open={!!selectedLog}
      >
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ padding: '20px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border-light)' }}>
                <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Merchant ID</Text>
                  <Text strong>{selectedLog.merchantId}</Text>
               </div>
               <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Endpoint URL</Text>
                  <Text strong style={{ fontSize: 12 }}>{selectedLog.url}</Text>
               </div>
               <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">Last Response</Text>
                  <Tag color={(selectedLog.responseCode === 200 || selectedLog.code === 200) ? 'success' : 'error'}>HTTP {selectedLog.responseCode || selectedLog.code || '???'}</Tag>
               </div>
            </div>

            <div>
              <Text strong style={{ fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 12 }}>Transmission Payload</Text>
              <pre style={{ background: '#0f172a', color: '#f8fafc', padding: '16px', borderRadius: 12, fontSize: 12, overflowX: 'auto' }}>
                {(() => {
                  try {
                    const p = typeof selectedLog.payload === 'string' ? JSON.parse(selectedLog.payload) : selectedLog.payload;
                    return JSON.stringify(p, null, 2);
                  } catch (e) {
                    return selectedLog.payload || '{}';
                  }
                })()}
              </pre>
            </div>
            
            <Button block type="primary" icon={<RefreshCw size={14} />} style={{ background: 'var(--fk-primary)', borderColor: 'var(--fk-primary)', fontWeight: 800 }}>
              Manual Trigger Redelivery
            </Button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
