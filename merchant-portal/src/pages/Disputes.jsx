import React, { useEffect, useState } from 'react';
import { 
  Typography, Space, Row, Col, Table, Tag, Button, 
  Card, Statistic, Modal, Form, Input, message, Badge, Tooltip 
} from 'antd';
import { 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search, 
  Filter,
  ShieldAlert,
  MessageSquare,
  History as HistoryIcon,
  LifeBuoy
} from 'lucide-react';
import { getDisputes } from '../api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

export default function Disputes() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getDisputes();
      setData(res);
    } catch (e) {
      message.error('Failed to load disputes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const columns = [
    {
      title: 'DISPUTE ID',
      dataIndex: 'id',
      key: 'id',
      render: (id) => <Text style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-sub)', fontSize: 11, fontWeight: 700 }}>{id.substring(0, 8).toUpperCase()}</Text>
    },
    {
      title: 'TRANSACTION REF',
      dataIndex: 'transactionExternalId',
      key: 'transactionExternalId',
      render: (ref) => <span style={{ color: 'var(--fk-text-main)', fontWeight: 700, fontSize: 13, fontFamily: 'var(--fk-font-mono)' }}>{ref}</span>
    },
    {
      title: 'REASON',
      dataIndex: 'reason',
      key: 'reason',
      render: (text) => <Text ellipsis style={{ maxWidth: 220, color: 'var(--fk-text-main)', fontSize: 13, fontWeight: 500 }}>{text}</Text>
    },
    {
      title: 'DATE RAISED',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <Text style={{ color: 'var(--fk-text-sub)', fontSize: 12, fontWeight: 600 }}>{dayjs(date).format('MMM DD, HH:mm')}</Text>
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const config = {
          PENDING: { color: 'warning', icon: <Clock size={12} />, label: 'PENDING_REVIEW' },
          INVESTIGATING: { color: 'processing', icon: <Search size={12} />, label: 'INVESTIGATING' },
          RESOLVED: { color: 'success', icon: <CheckCircle2 size={12} />, label: 'RESOLVED' },
          REFUNDED: { color: 'purple', icon: <AlertCircle size={12} />, label: 'REFUNDED' },
          REJECTED: { color: 'error', icon: <XCircle size={12} />, label: 'REJECTED' },
        };
        const { color, icon, label } = config[status] || config.PENDING;
        return (
          <Tag color={color} style={{ borderRadius: 6, fontWeight: 800, fontSize: 9, border: 'none', padding: '2px 10px' }}>
            <Space size={6}>{icon} {label}</Space>
          </Tag>
        );
      }
    },
    {
      title: 'RESOLUTION',
      dataIndex: 'adminNotes',
      key: 'adminNotes',
      align: 'right',
      render: (text) => text ? <Tooltip title={text}><Text type="secondary" ellipsis style={{ maxWidth: 180, fontSize: 12, fontWeight: 500 }}>{text}</Text></Tooltip> : <span style={{ color: '#cbd5e1' }}>—</span>
    }
  ];

  const activeCount = data.filter(d => d.status === 'PENDING' || d.status === 'INVESTIGATING').length;
  const resolvedCount = data.filter(d => d.status === 'RESOLVED' || d.status === 'REFUNDED').length;

  return (
    <div className="fade-in" style={{ paddingBottom: 40 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h2 className="fk-page-title" style={{ margin: 0 }}>Dispute Resolution</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Comprehensive claims management and transaction audit trail</div>
        </div>
        <Button 
          icon={<LifeBuoy size={16} />} 
          style={{ borderRadius: 12, height: 44, fontWeight: 800, border: '1px solid var(--fk-border)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}
        >
          Compliance Portal
        </Button>
      </div>

      <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <div className="fk-card" style={{ padding: '28px' }}>
             <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(245, 158, 11, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <ShieldAlert size={20} color="var(--fk-warning)" />
                </div>
                <div style={{ fontSize: 10, fontWeight: 900, color: 'var(--fk-text-sub)', letterSpacing: '1px', textTransform: 'uppercase' }}>Active Claims</div>
             </div>
             <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-1px' }}>{activeCount}</div>
             <div style={{ fontSize: 11, color: 'var(--fk-warning)', fontWeight: 700, marginTop: 8 }}>Awaiting terminal response</div>
          </div>
        </Col>
        <Col xs={24} sm={8}>
          <div className="fk-card" style={{ padding: '28px' }}>
             <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--fk-primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <CheckCircle2 size={20} color="var(--fk-primary)" />
                </div>
                <div style={{ fontSize: 10, fontWeight: 900, color: 'var(--fk-text-sub)', letterSpacing: '1px', textTransform: 'uppercase' }}>Resolved Pipeline</div>
             </div>
             <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-1px' }}>{resolvedCount}</div>
             <div style={{ fontSize: 11, color: 'var(--fk-primary)', fontWeight: 700, marginTop: 8 }}>Settled in the last 30 days</div>
          </div>
        </Col>
        <Col xs={24} sm={8}>
          <div className="fk-card" style={{ padding: '28px' }}>
             <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(59, 130, 246, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <HistoryIcon size={20} color="var(--fk-info)" />
                </div>
                <div style={{ fontSize: 10, fontWeight: 900, color: 'var(--fk-text-sub)', letterSpacing: '1px', textTransform: 'uppercase' }}>Network Dispute Rate</div>
             </div>
             <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-1px' }}>0.12<span style={{ fontSize: 16, opacity: 0.5 }}>%</span></div>
             <div style={{ fontSize: 11, color: 'var(--fk-primary)', fontWeight: 700, marginTop: 8 }}>Optimized vs industrial avg</div>
          </div>
        </Col>
      </Row>

      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <MessageSquare size={16} color="var(--fk-primary)" />
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-main)', letterSpacing: '1px', textTransform: 'uppercase' }}>Dispute Audit Journal</span>
           </div>
           <Button size="small" type="text" style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-primary)', letterSpacing: '0.5px' }}>EXPORT COMPLIANCE LOG</Button>
        </div>
        <Table 
          columns={columns} 
          dataSource={data} 
          loading={loading} 
          rowKey="id"
          pagination={{ pageSize: 10, position: ['bottomRight'] }}
          className="fk-table-refined"
          size="middle"
        />
      </div>
    </div>
  );
}
