import React, { useState } from 'react';
import { Table, Tag, Button, Space, Select, Typography, Drawer, App } from 'antd';
import { RefreshCw, ChevronRight, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import dayjs from 'dayjs';

import { getWebhookLogs } from '../api';
import useServerTable from '@fastkesh/shared/useServerTable.js';

const { Text } = Typography;

const STATUSES = ['ALL', 'PENDING', 'DELIVERED', 'RETRYING', 'FAILED'];

export default function WebhookLogs() {
  const { message } = App.useApp();
  const [status, setStatus] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState(null);

  // Paged on the server — this list used to be capped at the newest 20.
  const { rows: logs, summary, loading, pagination, reload: loadLogs } =
    useServerTable(getWebhookLogs, { pageSize: 15, filters: { status } });

  const columns = [
    {
      title: 'Event',
      dataIndex: 'eventType',
      render: (t) => <Tag style={{ borderRadius: 6, fontWeight: 600, background: 'var(--fk-surface-2)', color: 'var(--fk-text-secondary)', border: 'none' }}>{t || 'unknown'}</Tag>
    },
    {
      title: 'Endpoint',
      dataIndex: 'url',
      render: (v) => <Text ellipsis style={{ maxWidth: 200, fontSize: 12, color: 'var(--fk-text-secondary)' }}>{v}</Text>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s) => {
        let color = 'default';
        let Icon = Clock;
        if (s === 'DELIVERED') { color = 'success'; Icon = CheckCircle2; }
        if (s === 'RETRYING') { color = 'warning'; Icon = RefreshCw; }
        if (s === 'FAILED') { color = 'error'; Icon = AlertCircle; }
        return <Tag icon={<Icon size={12} style={{ marginRight: 4 }} />} color={color} style={{ fontWeight: 600 }}>{s}</Tag>;
      }
    },
    {
      title: 'HTTP',
      dataIndex: 'responseCode',
      render: (v) => <Text strong style={{ color: v === 200 ? 'var(--fk-success)' : 'var(--fk-danger)' }}>{v || '---'}</Text>
    },
    {
      title: 'Timestamp',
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

  const payloadText = (log) => {
    if (!log) return '{}';
    try {
      const p = typeof log.payload === 'string' ? JSON.parse(log.payload) : log.payload;
      return JSON.stringify(p, null, 2);
    } catch {
      return log.payload || '{}';
    }
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Webhook logs</h1>
          <Text style={{ color: 'var(--fk-text-muted)' }}>
            Delivery status for every webhook we've sent you{summary?.total ? ` — ${summary.total.toLocaleString()} in total` : ''}.
          </Text>
        </div>
        <Space>
          <Select value={status} onChange={setStatus} style={{ width: 170 }}
                  options={STATUSES.map((v) => ({ value: v, label: v === 'ALL' ? 'All statuses' : v }))} />
          <Button icon={<RefreshCw size={14} />} onClick={loadLogs} loading={loading} style={{ borderRadius: 8 }}>Refresh</Button>
        </Space>
      </div>

      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <Table
          columns={columns}
          dataSource={logs}
          loading={loading}
          pagination={pagination}
          rowKey="id"
          size="middle"
        />
      </div>

      {/* Log detail drawer */}
      <Drawer
        title={<span style={{ fontSize: 14, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Webhook delivery</span>}
        placement="right"
        width={520}
        onClose={() => setSelectedLog(null)}
        open={!!selectedLog}
        styles={{ body: { padding: 0, background: 'var(--fk-surface-2)' } }}
      >
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ padding: '24px', background: 'var(--fk-surface)', borderBottom: '1px solid var(--fk-border)' }}>
               <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <Tag color={selectedLog.status === 'DELIVERED' ? 'success' : 'error'} style={{ fontWeight: 600 }}>{selectedLog.status}</Tag>
                     <span style={{ fontSize: 12, color: 'var(--fk-text-secondary)', fontWeight: 600 }}>{dayjs(selectedLog.createdAt).format('YYYY-MM-DD HH:mm:ss')}</span>
                  </div>
                  <div style={{ padding: '12px', background: 'var(--fk-bg)', borderRadius: 10, border: '1px solid var(--fk-border)' }}>
                     <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-secondary)', marginBottom: 4 }}>Endpoint</div>
                     <div style={{ fontSize: 12, fontWeight: 600, fontFamily: 'var(--fk-font-mono)', wordBreak: 'break-all' }}>{selectedLog.url}</div>
                  </div>
               </Space>
            </div>
            <div style={{ flex: 1, padding: '24px', overflow: 'auto' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                 <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Request body</div>
                 <Button size="small" type="link" style={{ padding: 0, fontSize: 11, height: 'auto' }}
                         onClick={() => { navigator.clipboard.writeText(payloadText(selectedLog)); message.success('Copied'); }}>
                   Copy JSON
                 </Button>
               </div>
               <pre style={{
                 background: 'var(--fk-surface-2)', color: 'var(--fk-text-primary)', padding: '20px', borderRadius: 12,
                 fontSize: 12, fontFamily: 'var(--fk-font-mono)', lineHeight: 1.6, overflow: 'auto',
                 margin: 0, border: '1px solid var(--fk-border)'
               }}>
                 {payloadText(selectedLog)}
               </pre>

               {selectedLog.lastError && (
                 <div style={{ marginTop: 24 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-danger)', marginBottom: 12 }}>Error</div>
                    <div style={{ padding: '16px', background: 'var(--fk-danger-soft)', borderRadius: 10, color: 'var(--fk-danger)', fontSize: 12, fontFamily: 'var(--fk-font-mono)' }}>
                       {selectedLog.lastError}
                    </div>
                 </div>
               )}

               <div style={{ marginTop: 24 }}>
                 <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)', marginBottom: 12 }}>Delivery</div>
                 <div style={{ padding: '12px 16px', background: 'var(--fk-surface)', borderRadius: 10, border: '1px solid var(--fk-border)' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 4 }}>Attempts</div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{selectedLog.attempts} / 5</div>
                 </div>
               </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
