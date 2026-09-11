import React, { useState } from 'react';
import {
  Table,
  Tag,
  Typography,
  Space,
  Input,
  Button,
  Drawer,
  Row,
  Col
} from 'antd';
import {
  Search,
  RefreshCcw,
  User,
  ShieldAlert,
  Code,
  FileText,
  Activity
} from 'lucide-react';
import { getAuditLogs } from '../api';
import dayjs from 'dayjs';
import KpiCard from '@fastkesh/shared/KpiCard.jsx';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import useDebouncedValue from '@fastkesh/shared/useDebouncedValue.js';

const { Text } = Typography;

export default function AuditLogs() {
  const [searchText, setSearchText] = useState('');
  const q = useDebouncedValue(searchText.trim());

  const [selectedLog, setSelectedLog] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // The whole trail, server-paged (it used to stop at the latest 100 events).
  const { rows, summary, loading, pagination, reload: loadLogs } =
    useServerTable(getAuditLogs, { filters: { q } });

  const openDrawer = (log) => {
    setSelectedLog(log);
    setDrawerOpen(true);
  };

  const columns = [
    {
      title: 'Timestamp',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 180,
      render: (date) => <Text style={{ color: 'var(--fk-text-secondary)', fontSize: 13 }}>{dayjs(date).format('MMM DD, YYYY · HH:mm:ss')}</Text>,
      sorter: (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    },
    {
      title: 'Admin',
      dataIndex: 'performerEmail',
      key: 'performerEmail',
      render: (email) => (
        <Space>
          <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--fk-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
             <User size={14} color="var(--fk-text-muted)" />
          </div>
          <Text style={{ fontWeight: 600, color: 'var(--fk-text-primary)' }}>{email}</Text>
        </Space>
      )
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      render: (action) => {
        let color = 'default';
        if (action?.includes('APPROVE') || action?.includes('CREATE') || action?.includes('VERIFY') || action?.includes('COMPLETE')) color = 'success';
        if (action?.includes('DELETE') || action?.includes('REGEN') || action?.includes('REVOKE')) color = 'warning';
        if (action?.includes('REJECT') || action?.includes('FAIL') || action?.includes('SUSPEND')) color = 'error';

        return <Tag color={color} style={{ borderRadius: 6, fontWeight: 600 }}>{action}</Tag>;
      }
    },
    {
      title: 'Target',
      key: 'target',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)' }}>{record.targetType}</Text>
          <Text style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>{record.targetId || 'SYSTEM'}</Text>
        </Space>
      )
    },
    {
      title: 'IP address',
      dataIndex: 'ipAddress',
      key: 'ipAddress',
      width: 140,
      render: (ip) => <Tag style={{ fontFamily: 'var(--fk-font-mono)', borderRadius: 6, background: 'var(--fk-surface-2)', border: '1px solid var(--fk-border)' }}>{ip || 'Unknown'}</Tag>
    },
    {
      title: '',
      align: 'right',
      key: 'actions',
      render: (_, record) => (
        <Button size="small" onClick={() => openDrawer(record)} style={{ borderRadius: 6, fontWeight: 600 }}>
           View
        </Button>
      )
    }
  ];

  // Safely parse JSON details
  let formattedJson = '';
  if (selectedLog?.details) {
    try {
      formattedJson = JSON.stringify(JSON.parse(selectedLog.details), null, 2);
    } catch {
      formattedJson = selectedLog.details;
    }
  }

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Audit log</h1>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
            Every administrative action, with who, when and from where.
          </Text>
        </div>
        <Space>
           <Button icon={<FileText size={14} />}>Export CSV</Button>
           <Button type="primary" icon={<RefreshCcw size={14} />} onClick={loadLogs} loading={loading}>Refresh</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}><KpiCard title="Total events" value={(summary?.total ?? 0).toLocaleString()} icon={ShieldAlert} iconBg="var(--fk-danger-soft)" iconColor="var(--fk-danger)" /></Col>
        <Col xs={24} sm={8}><KpiCard title="Today" value={summary?.today ?? 0} icon={Activity} iconBg="var(--fk-info-soft)" iconColor="var(--fk-info)" /></Col>
        <Col xs={24} sm={8}><KpiCard title="Admins" value={summary?.performers ?? 0} icon={User} iconBg="var(--fk-surface-2)" iconColor="var(--fk-text-secondary)" /></Col>
      </Row>

      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
          <Input
            placeholder="Search by admin, action or IP"
            prefix={<Search size={16} color="var(--fk-text-muted)" />}
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            style={{ width: 400, borderRadius: 8 }}
            allowClear
          />
        </div>

        <Table
          columns={columns}
          dataSource={rows}
          loading={loading}
          rowKey="id"
          pagination={pagination}
          size="small"
        />
      </div>

      {/* ── Inspect drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}><Code size={18} color="var(--fk-text-secondary)" /> Audit event</span>}
        placement="right"
        width={600}
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
      >
        {selectedLog && (
          <div>
            <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 8, border: '1px solid var(--fk-border)', marginBottom: 24 }}>
               <Row gutter={[16, 16]}>
                 <Col span={12}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 4 }}>Timestamp</div>
                   <div style={{ fontSize: 14, color: 'var(--fk-text-primary)', fontWeight: 600 }}>{dayjs(selectedLog.timestamp).format('MMMM DD, YYYY HH:mm:ss')}</div>
                 </Col>
                 <Col span={12}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 4 }}>Admin</div>
                   <div style={{ fontSize: 14, color: 'var(--fk-text-primary)', fontWeight: 600 }}>{selectedLog.performerEmail}</div>
                 </Col>
                 <Col span={12}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 4 }}>Action</div>
                   <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>{selectedLog.action}</Tag>
                 </Col>
                 <Col span={12}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 4 }}>IP address</div>
                   <div style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 14, color: 'var(--fk-text-primary)' }}>{selectedLog.ipAddress || 'Unknown'}</div>
                 </Col>
               </Row>
            </div>

            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)', marginBottom: 12 }}>Details</div>
            <div style={{
               background: 'var(--fk-surface-2)',
               color: 'var(--fk-text-primary)',
               padding: '16px',
               borderRadius: '8px',
               fontFamily: 'var(--fk-font-mono)',
               fontSize: '13px',
               whiteSpace: 'pre-wrap',
               wordBreak: 'break-all',
               border: '1px solid var(--fk-border)',
               maxHeight: '400px',
               overflowY: 'auto'
            }}>
              {formattedJson}
            </div>

            <div style={{ marginTop: 24, padding: '12px 16px', background: 'var(--fk-info-soft)', borderRadius: 8 }}>
               <Text style={{ fontSize: 12, color: 'var(--fk-text-secondary)' }}>
                 <strong>Security notice:</strong> audit logs are cryptographically hashed and immutable. Editing records directly in the database triggers an integrity alert.
               </Text>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
