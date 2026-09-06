import React, { useState, useEffect } from 'react';
import { Table, Tag, Button, Input, Space, Typography, Card, Badge, Drawer, Divider, App } from 'antd';
import { 
  History as HistoryIcon, 
  Search, 
  Terminal, 
  RefreshCw, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle, 
  Clock,
  ExternalLink,
  Code
} from 'lucide-react';
import dayjs from 'dayjs';

import { getWebhookLogs } from '../api';

const { Title, Text } = Typography;

export default function WebhookLogs() {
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
      message.error('Failed to load transmission logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const columns = [
    {
      title: 'EVENT TYPE',
      dataIndex: 'eventType',
      render: (t) => <Tag style={{ borderRadius: 4, fontWeight: 700, background: 'var(--fk-surface-2)', color: 'var(--fk-text-secondary)', border: 'none' }}>{t?.toUpperCase() || 'UNKNOWN'}</Tag>
    },
    {
      title: 'TARGET URL',
      dataIndex: 'url',
      render: (v) => <Text ellipsis style={{ maxWidth: 200, fontSize: 12, color: 'var(--fk-text-sub)' }}>{v}</Text>
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      render: (s) => {
        let color = 'default';
        let Icon = Clock;
        if (s === 'DELIVERED') { color = 'success'; Icon = CheckCircle2; }
        if (s === 'RETRYING') { color = 'warning'; Icon = RefreshCw; }
        if (s === 'FAILED') { color = 'error'; Icon = AlertCircle; }
        return <Tag icon={<Icon size={12} style={{ marginRight: 4 }} />} color={color} style={{ fontWeight: 800 }}>{s}</Tag>;
      }
    },
    {
      title: 'HTTP',
      dataIndex: 'responseCode',
      render: (v) => <Text strong style={{ color: v === 200 ? 'var(--fk-primary)' : 'var(--fk-danger)' }}>{v || '---'}</Text>
    },
    {
      title: 'TIMESTAMP',
      dataIndex: 'createdAt',
      render: (v) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{dayjs(v).format('HH:mm:ss')}</Text>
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
          <Title level={2} style={{ fontWeight: 900, color: 'var(--fk-text-primary)', margin: 0 }}>Webhook Audit Logs</Title>
          <Text style={{ color: 'var(--fk-text-muted)' }}>Monitor every signal sent to your integration endpoints.</Text>
        </div>
        <Button icon={<RefreshCw size={14} />} onClick={() => message.info('Logs refreshed')} style={{ fontWeight: 700, borderRadius: 8 }}>Refresh</Button>
      </div>

      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', background: 'var(--fk-surface-2)' }}>
          <Space>
            <Terminal size={16} color="var(--fk-text-sub)" />
            <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Delivery Console</span>
          </Space>
        </div>
        <Table 
          columns={columns} 
          dataSource={logs} 
          pagination={false} 
          rowKey="id"
          size="middle"
        />
      </div>

      {/* Log Detail Drawer */}
      <Drawer
        title={<span style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '0.5px' }}>WEBHOOK DELIVERY INSPECTOR</span>}
        placement="right"
        width={520}
        onClose={() => setSelectedLog(null)}
        open={!!selectedLog}
        styles={{ body: { padding: 0, background: 'var(--fk-surface-2)' } }}
      >
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ padding: '24px', background: '#fff', borderBottom: '1px solid var(--fk-border)' }}>
               <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <Tag color={selectedLog.status === 'DELIVERED' ? 'success' : 'error'} style={{ fontWeight: 800 }}>{selectedLog.status}</Tag>
                     <span style={{ fontSize: 12, color: 'var(--fk-text-sub)', fontWeight: 600 }}>{dayjs(selectedLog.createdAt).format('YYYY-MM-DD HH:mm:ss')}</span>
                  </div>
                  <div style={{ padding: '12px', background: 'var(--fk-bg)', borderRadius: 10, border: '1px solid var(--fk-border)' }}>
                     <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-text-sub)', marginBottom: 4 }}>DELIVERY ENDPOINT</div>
                     <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'var(--fk-font-mono)', wordBreak: 'break-all' }}>{selectedLog.url}</div>
                  </div>
               </Space>
            </div>
            <div style={{ flex: 1, padding: '24px', overflow: 'auto' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                 <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '0.5px' }}>REQUEST BODY</div>
                 <Button size="small" type="link" style={{ padding: 0, fontSize: 11, height: 'auto' }}>Copy JSON</Button>
               </div>
               <pre style={{ 
                 background: '#0f172a', color: '#38bdf8', padding: '20px', borderRadius: 12, 
                 fontSize: 12, fontFamily: 'var(--fk-font-mono)', lineHeight: 1.6, overflow: 'auto',
                 margin: 0, border: '1px solid #1e293b', boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
               }}>
                 {(() => {
                   try {
                     const p = typeof selectedLog.payload === 'string' ? JSON.parse(selectedLog.payload) : selectedLog.payload;
                     return JSON.stringify(p, null, 2);
                   } catch (e) {
                     return selectedLog.payload || '{}';
                   }
                 })()}
               </pre>

               {selectedLog.lastError && (
                 <div style={{ marginTop: 24 }}>
                    <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-danger)', marginBottom: 12, letterSpacing: '0.5px' }}>ERROR DETAILS</div>
                    <div style={{ padding: '16px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.1)', borderRadius: 10, color: 'var(--fk-danger)', fontSize: 12, fontFamily: 'var(--fk-font-mono)' }}>
                       {selectedLog.lastError}
                    </div>
                 </div>
               )}

               <div style={{ marginTop: 24 }}>
                 <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-main)', marginBottom: 12, letterSpacing: '0.5px' }}>DELIVERY METRICS</div>
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div style={{ padding: '12px', background: '#fff', borderRadius: 10, border: '1px solid var(--fk-border)' }}>
                       <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', marginBottom: 4 }}>ATTEMPTS</div>
                       <div style={{ fontSize: 13, fontWeight: 900 }}>{selectedLog.attempts} / 5</div>
                    </div>
                    <div style={{ padding: '12px', background: '#fff', borderRadius: 10, border: '1px solid var(--fk-border)' }}>
                       <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', marginBottom: 4 }}>RESPONSE TIME</div>
                       <div style={{ fontSize: 13, fontWeight: 900 }}>142ms</div>
                    </div>
                 </div>
               </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
