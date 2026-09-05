import React, { useState, useEffect } from 'react';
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
  Terminal,
  Activity
} from 'lucide-react';
import { getAuditLogs } from '../api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

/* ── KPI Card Component ── */
function KpiCard({ title, value, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="fk-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
            {title}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{value}</div>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={22} color={iconColor} />
        </div>
      </div>
    </div>
  );
}

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  
  const [selectedLog, setSelectedLog] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await getAuditLogs();
      setLogs(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    log.performerEmail?.toLowerCase().includes(searchText.toLowerCase()) ||
    log.action?.toLowerCase().includes(searchText.toLowerCase()) ||
    log.details?.toLowerCase().includes(searchText.toLowerCase()) ||
    log.ipAddress?.includes(searchText)
  );

  const openDrawer = (log) => {
    setSelectedLog(log);
    setDrawerOpen(true);
  };

  const columns = [
    {
      title: 'TIMESTAMP',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 180,
      render: (date) => <Text style={{ color: 'var(--fk-text-secondary)', fontSize: 13 }}>{dayjs(date).format('MMM DD, YYYY · HH:mm:ss')}</Text>,
      sorter: (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    },
    {
      title: 'ADMIN',
      dataIndex: 'performerEmail',
      key: 'performerEmail',
      render: (email) => (
        <Space>
          <div style={{ width: 28, height: 28, borderRadius: 6, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
             <User size={14} color="#64748b" />
          </div>
          <Text style={{ fontWeight: 600, color: 'var(--fk-text-primary)' }}>{email}</Text>
        </Space>
      )
    },
    {
      title: 'ACTION',
      dataIndex: 'action',
      key: 'action',
      render: (action) => {
        let color = 'default';
        if (action?.includes('APPROVE') || action?.includes('CREATE') || action?.includes('VERIFY') || action?.includes('COMPLETE')) color = 'success';
        if (action?.includes('DELETE') || action?.includes('REGEN') || action?.includes('REVOKE')) color = 'warning';
        if (action?.includes('REJECT') || action?.includes('FAIL') || action?.includes('SUSPEND')) color = 'error';
        
        return <Tag color={color} style={{ borderRadius: 6, fontWeight: 700 }}>{action}</Tag>;
      }
    },
    {
      title: 'TARGET',
      key: 'target',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>{record.targetType}</Text>
          <Text style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>{record.targetId || 'SYSTEM'}</Text>
        </Space>
      )
    },
    {
      title: 'IP ADDRESS',
      dataIndex: 'ipAddress',
      key: 'ipAddress',
      width: 140,
      render: (ip) => <Tag style={{ fontFamily: 'var(--fk-font-mono)', borderRadius: 4, background: 'var(--fk-surface-2)', border: '1px solid var(--fk-border)' }}>{ip || 'Unknown'}</Tag>
    },
    {
      title: '',
      align: 'right',
      key: 'actions',
      render: (_, record) => (
        <Button size="small" onClick={() => openDrawer(record)} style={{ borderRadius: 6, fontWeight: 600 }}>
           Inspect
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
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 20 }}>
            System Audit Trail
          </Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>
            Immutable log of all administrative and system-level actions.
          </Text>
        </div>
        <Space>
           <Button icon={<FileText size={14} />}>Export CSV</Button>
           <Button type="primary" icon={<RefreshCcw size={14} />} onClick={loadLogs} loading={loading}>Refresh Feed</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}><KpiCard title="Total Audit Events" value={logs.length} icon={ShieldAlert} iconBg="#fef2f2" iconColor="#ef4444" /></Col>
        <Col span={8}><KpiCard title="Events Today" value={logs.filter(l => dayjs(l.timestamp).isSame(dayjs(), 'day')).length} icon={Activity} iconBg="#eff6ff" iconColor="#3b82f6" /></Col>
        <Col span={8}><KpiCard title="System Agents" value={new Set(logs.map(l => l.performerEmail)).size} icon={Terminal} iconBg="#f8fafc" iconColor="#475569" /></Col>
      </Row>

      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
          <Input
            placeholder="Search by admin email, action, or IP address..."
            prefix={<Search size={16} color="#94a3b8" />}
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            style={{ width: 400, borderRadius: 8 }}
            allowClear
          />
        </div>

        <Table 
          columns={columns} 
          dataSource={filteredLogs} 
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 15 }}
          size="small"
        />
      </div>

      {/* ── Inspect Drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}><Code size={18} color="#0f172a" /> Inspect Audit Event</span>}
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
                   <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Timestamp</div>
                   <div style={{ fontSize: 14, color: 'var(--fk-text-primary)', fontWeight: 600 }}>{dayjs(selectedLog.timestamp).format('MMMM DD, YYYY HH:mm:ss')}</div>
                 </Col>
                 <Col span={12}>
                   <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Admin Signature</div>
                   <div style={{ fontSize: 14, color: 'var(--fk-text-primary)', fontWeight: 600 }}>{selectedLog.performerEmail}</div>
                 </Col>
                 <Col span={12}>
                   <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Action Performed</div>
                   <Tag color="blue" style={{ margin: 0, fontWeight: 700 }}>{selectedLog.action}</Tag>
                 </Col>
                 <Col span={12}>
                   <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>IP Address</div>
                   <div style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 14, color: 'var(--fk-text-primary)' }}>{selectedLog.ipAddress || 'Unknown'}</div>
                 </Col>
               </Row>
            </div>

            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)', marginBottom: 12 }}>Payload Details</div>
            <div style={{ 
               background: '#1e293b', 
               color: '#e2e8f0', 
               padding: '16px', 
               borderRadius: '8px', 
               fontFamily: 'var(--fk-font-mono)', 
               fontSize: '13px', 
               whiteSpace: 'pre-wrap',
               wordBreak: 'break-all',
               border: '1px solid #0f172a',
               maxHeight: '400px',
               overflowY: 'auto'
            }}>
              {formattedJson}
            </div>
            
            <div style={{ marginTop: 24, padding: '12px 16px', background: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe' }}>
               <Text style={{ fontSize: 12, color: '#1d4ed8' }}>
                 <strong>Security Notice:</strong> Audit logs are cryptographically hashed and immutable. Any attempt to modify records directly in the database will trigger an integrity alert.
               </Text>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
