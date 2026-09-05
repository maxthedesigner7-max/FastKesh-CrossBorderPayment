import React, { useState, useEffect, useCallback } from 'react';
import { 
  Table, Space, Typography, Button, 
  Row, Col, Tooltip, Empty
} from 'antd';
import { 
  Coins, 
  Clock,
  ShieldCheck,
  RefreshCw,
  Search,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  FileText
} from 'lucide-react';
import { getCommissions } from '../api';
import { fmtUSD } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

export default function AgentCommissions() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try { 
      const res = await getCommissions();
      setData(res);
    } catch (e) {
      console.error('Failed to load commissions:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const stats = {
    totalEarned: data.reduce((s, e) => s + parseFloat(e.amount || 0), 0),
    count: data.length,
    today: data.filter(e => dayjs(e.createdAt).isAfter(dayjs().startOf('day'))).reduce((s, e) => s + parseFloat(e.amount || 0), 0)
  };

  const columns = [
    {
      title: 'LEDGER REFERENCE',
      key: 'id',
      render: (_, r) => (
        <Space size={10}>
          <div style={{ width: 4, height: 24, borderRadius: 2, background: 'var(--fk-primary)' }} />
          <div>
            <Text strong style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12, letterSpacing: '0.5px', color: 'var(--fk-text-main)' }}>
              {r.id?.substring(0, 8).toUpperCase()}
            </Text>
            <div style={{ fontSize: 10, color: 'var(--fk-text-sub)', fontWeight: 600 }}>ENTRY TYPE: COMMISSION_EARNED</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'DESCRIPTION',
      dataIndex: 'description',
      render: (v) => <Text style={{ fontSize: 12, color: 'var(--fk-text-main)', fontWeight: 500 }}>{v}</Text>,
    },
    {
      title: 'EARNING (USD)',
      dataIndex: 'amount',
      align: 'right',
      render: (v) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-primary)' }}>+{fmtUSD(v)}</div>
          <Text style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-sub)', textTransform: 'uppercase' }}>Immutable Credit</Text>
        </div>
      ),
    },
    {
      title: 'TIMESTAMP',
      dataIndex: 'createdAt',
      render: (v) => (
        <Space size={6}>
          <Clock size={12} color="var(--fk-text-sub)" />
          <Text style={{ fontSize: 12, color: 'var(--fk-text-sub)', fontWeight: 500 }}>{dayjs(v).format('MMM D, YYYY · HH:mm:ss')}</Text>
        </Space>
      ),
    },
    {
      title: '',
      key: 'action',
      align: 'right',
      render: (_, r) => (
        <Tooltip title="View Transaction Detail">
          <Button type="text" icon={<ChevronRight size={18} color="var(--fk-border)" />} />
        </Tooltip>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }} className="fade-in">
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div>
          <h2 className="fk-page-title" style={{ margin: 0 }}>Earnings Ledger</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Immutable record of all commissions earned via the FastKesh Network</div>
        </div>
        <Space size={12}>
           <Button icon={<Search size={14} />} style={{ borderRadius: 10, height: 40, fontWeight: 600 }}>Audit Lookup</Button>
           <Button 
            type="primary"
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />} 
            onClick={load}
            style={{ borderRadius: 10, height: 40, fontWeight: 700, background: 'var(--fk-text-main)', border: 'none' }}
           >
             Sync Records
           </Button>
        </Space>
      </div>

      {/* Stats row */}
      <Row gutter={[20, 20]}>
        <Col span={8}>
          <div className="fk-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
               <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                 <Coins size={18} color="var(--fk-primary)" />
               </div>
               <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-sub)', letterSpacing: '0.5px' }}>LIFETIME EARNINGS</span>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--fk-text-main)', lineHeight: 1 }}>{fmtUSD(stats.totalEarned)}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 600, marginTop: 12 }}>Cumulative across {stats.count} settlements</div>
          </div>
        </Col>
        <Col span={8}>
          <div className="fk-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
               <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                 <TrendingUp size={18} color="#3b82f6" />
               </div>
               <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-sub)', letterSpacing: '0.5px' }}>TODAY'S CUT</span>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--fk-text-main)', lineHeight: 1 }}>{fmtUSD(stats.today)}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 600, marginTop: 12 }}>Earnings since 00:00 UTC</div>
          </div>
        </Col>
        <Col span={8}>
          <div className="fk-card" style={{ padding: '24px', background: 'var(--fk-text-main)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
               <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                 <ShieldCheck size={18} color="#fff" />
               </div>
               <span style={{ fontSize: 11, fontWeight: 800, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.5px' }}>VERIFIED BY LEDGER</span>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#fff', lineHeight: 1 }}>ACTIVE</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: 600, marginTop: 12 }}>Node: AGENT_SYSTEM_V1</div>
          </div>
        </Col>
      </Row>

      {/* Main Table */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', gap: 10, background: 'var(--fk-bg)' }}>
          <FileText size={16} color="var(--fk-primary)" />
          <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--fk-text-main)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Commission Audit Log</span>
        </div>
        <Table 
          columns={columns} 
          dataSource={data} 
          loading={loading} 
          rowKey="id"
          pagination={{ pageSize: 10, position: ['bottomRight'] }}
          className="fk-table-refined"
          size="middle"
          locale={{ emptyText: <Empty description="No commission records found in ledger." style={{ padding: 40 }} /> }}
        />
      </div>

    </Space>
  );
}
