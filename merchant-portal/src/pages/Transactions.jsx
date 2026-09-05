import React, { useState, useEffect, useCallback } from 'react';
import { 
  Table, Tag, Space, Typography, Badge, Drawer, Descriptions, Button, 
  Row, Col, Input, Divider, Modal, Form , App 
} from 'antd';
import { 
  ArrowLeftRight, 
  Activity,
  Eye,
  Hash,
  Clock,
  ShieldCheck,
  CreditCard,
  Globe,
  Search,
  Filter,
  RefreshCw,
  ChevronRight,
  Wallet,
  Shield,
  ArrowUpRight,
  ShieldAlert
} from 'lucide-react';
import { getTransactions, createDispute } from '../api';
import { fmtBDT, fmtUSD, fmt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

const STATE_CONFIG = {
  COMPLETED: { color: 'success', label: 'SETTLED', bg: '#f0fdf4' },
  VERIFIED:  { color: 'processing', label: 'VERIFIED', bg: '#eff6ff' },
  ASSIGNED:  { color: 'warning', label: 'IN PROGRESS', bg: '#fffbeb' },
  INIT:      { color: 'default', label: 'INITIATED', bg: '#f8fafc' },
  EXPIRED:   { color: 'error', label: 'EXPIRED', bg: '#fef2f2' },
  DISPUTED:  { color: 'orange', label: 'DISPUTED', bg: '#fff7ed' },
};

export default function Transactions() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [detail, setDetail] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [disputeModal, setDisputeModal] = useState(null);
  const [disputeForm] = Form.useForm();
  const { message: msg } = App.useApp();

  const load = useCallback(async () => {
    setLoading(true);
    try { 
      const res = await getTransactions(); 
      setData(res); 
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = data.filter(t => {
    const matchesFilter = filter === 'ALL' || t.state === filter;
    const matchesSearch = !searchTerm || t.externalId?.toLowerCase().includes(searchTerm.toLowerCase()) || t.id?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const stats = {
    total: data.length,
    volume: data.reduce((s, t) => s + parseFloat(t.usdAmount || 0), 0),
    completed: data.filter(t => t.state === 'COMPLETED').length
  };

  const columns = [
    {
      title: 'TRANSACTION REFERENCE',
      key: 'id',
      width: 280,
      render: (_, r) => (
        <Space size={14}>
          <div style={{ width: 36, height: 36, background: 'var(--fk-bg)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
            <Hash size={16} color="var(--fk-primary)" />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-main)', letterSpacing: '0.2px', fontFamily: 'var(--fk-font-mono)' }}>{r.externalId}</div>
            <div style={{ fontSize: 9, color: 'var(--fk-text-sub)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', marginTop: 2 }}>NODE_ID: {r.id?.substring(0, 8)}</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'LOCAL DISBURSEMENT',
      key: 'payout',
      render: (_, r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>{fmtBDT(r.localAmount)}</div>
        </div>
      ),
    },
    {
      title: 'USD PRINCIPAL',
      dataIndex: 'usdAmount',
      align: 'right',
      render: (v) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-muted)' }}>{fmtUSD(v)}</div>
          <div style={{ fontSize: 9, color: '#cbd5e1', fontWeight: 800, letterSpacing: '0.5px' }}>SETTLEMENT_BASE</div>
        </div>
      ),
    },
    {
      title: 'AUDIT STATE',
      dataIndex: 'state',
      align: 'center',
      render: (v) => {
        const c = STATE_CONFIG[v] || STATE_CONFIG.INIT;
        return (
          <Tag color={c.color} style={{ borderRadius: 6, fontWeight: 900, padding: '2px 12px', fontSize: 9, border: 'none', letterSpacing: '0.5px' }}>
            {c.label}
          </Tag>
        );
      },
    },
    {
      title: 'NODE TIMESTAMP',
      dataIndex: 'createdAt',
      render: (v) => (
        <div style={{ fontSize: 12, color: 'var(--fk-text-sub)', fontWeight: 600 }}>
          {dayjs(v).format('MMM DD, YYYY')}
          <div style={{ fontSize: 10, color: '#cbd5e1', fontWeight: 800, letterSpacing: '0.5px', marginTop: 2 }}>{dayjs(v).format('HH:mm:ss')} UTC</div>
        </div>
      ),
    },
    {
      title: '',
      key: 'action',
      align: 'right',
      render: (_, r) => <Button type="text" icon={<ChevronRight size={18} color="#cbd5e1" />} onClick={() => setDetail(r)} style={{ borderRadius: 8 }} />,
    },
  ];

  return (
    <div className="fade-in" style={{ paddingBottom: 40 }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h2 className="fk-page-title" style={{ margin: 0 }}>Transaction Ledger</h2>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Immutable audit journal for all cross-border liquidity transmissions</div>
        </div>
        <Space size={16}>
           <Button 
             icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />} 
             onClick={load}
             style={{ borderRadius: 12, fontWeight: 800, fontSize: 12, height: 44, border: '1px solid var(--fk-border)', textTransform: 'uppercase', letterSpacing: '0.5px' }}
           >
             SYNC_STREAM
           </Button>
           <Button 
             type="primary" 
             icon={<ArrowUpRight size={16} />} 
             style={{ background: 'var(--fk-text-main)', borderColor: 'var(--fk-text-main)', borderRadius: 12, height: 44, fontWeight: 900, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.5px', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)' }}
           >
             EXPORT_AUDIT
           </Button>
        </Space>
      </div>

      {/* Insight Bar */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        {[
          { label: 'SETTLED VOLUME', value: fmtBDT(data.reduce((s, t) => s + (t.state === 'COMPLETED' ? parseFloat(t.localAmount || 0) : 0), 0)), icon: Wallet, color: 'var(--fk-primary)', sub: 'Gross throughput (BDT)' },
          { label: 'TOTAL PACKETS', value: stats.total, icon: Activity, color: '#3b82f6', sub: 'Network transmissions' },
          { label: 'NODE INTEGRITY', value: '100%', icon: ShieldCheck, color: 'var(--fk-primary)', sub: 'System reliability' },
          { label: 'ACTIVE RAILS', value: '1 NODE', icon: Globe, color: '#f59e0b', sub: 'Bangladesh corridor' },
        ].map((s, i) => (
          <Col span={6} key={i}>
            <div className="fk-card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--fk-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
                <s.icon size={20} color={s.color} />
              </div>
              <div>
                <div style={{ fontSize: 9, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>{s.value}</div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Main Stream Console */}
      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '0 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              ['ALL', 'ALL_ACTIVITY'], 
              ['COMPLETED', 'SETTLED'], 
              ['ASSIGNED', 'IN_PROGRESS'], 
              ['EXPIRED', 'EXPIRED']
            ].map(([key, label]) => (
              <button key={key} onClick={() => setFilter(key)} style={{
                padding: '20px 16px', border: 'none', background: 'none', cursor: 'pointer',
                fontSize: 11, fontWeight: filter === key ? 900 : 700,
                color: filter === key ? 'var(--fk-primary)' : '#94a3b8',
                borderBottom: filter === key ? '2px solid var(--fk-primary)' : '2px solid transparent',
                transition: 'all 0.2s',
                letterSpacing: '1px',
                textTransform: 'uppercase'
              }}>
                {label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#fff', padding: '6px 16px', borderRadius: 10, border: '1px solid var(--fk-border)' }}>
            <Search size={14} color="#94a3b8" />
            <Input 
              placeholder="SEARCH_REF..." 
              variant="borderless"
              onChange={e => setSearchTerm(e.target.value)}
              style={{ width: 180, fontSize: 12, fontWeight: 600, padding: 0 }}
            />
          </div>
        </div>
        <Table 
          columns={columns} 
          dataSource={filtered} 
          loading={loading} 
          rowKey="id"
          pagination={{ pageSize: 12, showSizeChanger: false, position: ['bottomRight'] }}
          size="middle"
          className="fk-table-refined"
        />
      </div>

      {/* Detail Audit Drawer */}
      <Drawer
        width={540}
        open={!!detail}
        onClose={() => setDetail(null)}
        styles={{ 
          header: { borderBottom: '1px solid var(--fk-border)', padding: '24px 32px' },
          body: { padding: '32px' }
        }}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--fk-primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={22} color="var(--fk-primary)" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>Audit Protocol</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Immutable Transmission Record</div>
            </div>
          </div>
        }
      >
        {detail && (
          <Space direction="vertical" size={32} style={{ width: '100%' }}>
            <div style={{ padding: '32px', background: 'var(--fk-bg)', borderRadius: 20, border: '1px solid var(--fk-border)', textAlign: 'center' }}>
              <Text style={{ fontSize: 10, fontWeight: 900, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', marginBottom: 12 }}>Principal Disbursement</Text>
              <div style={{ fontSize: 36, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-1.5px' }}>{fmtBDT(detail.localAmount)}</div>
              <Tag color={STATE_CONFIG[detail.state]?.color} style={{ marginTop: 20, padding: '4px 16px', borderRadius: 20, fontWeight: 900, border: 'none', fontSize: 10, letterSpacing: '0.5px' }}>
                {STATE_CONFIG[detail.state]?.label}
              </Tag>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Network Identifiers</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 700, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 600, fontSize: 12, fontFamily: 'var(--fk-font-mono)' } }}>
                <Descriptions.Item label="REFERENCE_ID">{detail.externalId}</Descriptions.Item>
                <Descriptions.Item label="GLOBAL_TRACE_ID">{detail.id}</Descriptions.Item>
              </Descriptions>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Execution Metrics</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 800, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 700, fontSize: 13 } }}>
                <Descriptions.Item label="APPLIED_FX">{parseFloat(detail.fxRate || 0).toFixed(6)}</Descriptions.Item>
                <Descriptions.Item label="USD_VALUATION"><span style={{ color: 'var(--fk-primary)', fontWeight: 900 }}>{fmtUSD(detail.usdAmount)}</span></Descriptions.Item>
              </Descriptions>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--fk-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 16 }}>Temporal Journal</div>
              <Descriptions column={1} bordered size="small" styles={{ label: { width: 160, background: 'var(--fk-bg)', color: 'var(--fk-text-muted)', fontWeight: 800, fontSize: 10, letterSpacing: '0.5px' }, content: { fontWeight: 600, fontSize: 12 } }}>
                <Descriptions.Item label="INITIATED">{dayjs(detail.createdAt).format('MMMM DD, YYYY · HH:mm:ss')}</Descriptions.Item>
                <Descriptions.Item label="FINALIZED">{detail.completedAt ? dayjs(detail.completedAt).format('MMMM DD, YYYY · HH:mm:ss') : 'IN_TRANSIT'}</Descriptions.Item>
              </Descriptions>
            </div>

            <div style={{ padding: '24px', borderRadius: 16, border: '1px solid #fee2e2', background: 'rgba(254, 242, 242, 0.5)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#991b1b', letterSpacing: '-0.2px' }}>Audit Flag Required?</div>
                <div style={{ fontSize: 12, color: '#ef4444', fontWeight: 500, marginTop: 2 }}>Initiate a formal dispute protocol.</div>
              </div>
              <Button 
                danger 
                type="primary" 
                icon={<ShieldAlert size={14} />} 
                onClick={() => setDisputeModal(detail)}
                disabled={detail.state === 'DISPUTED' || detail.state === 'REFUNDED'}
                style={{ borderRadius: 10, fontWeight: 800, fontSize: 11, textTransform: 'uppercase', height: 40 }}
              >
                {detail.state === 'DISPUTED' ? 'LOCKED' : 'FLAG_NODE'}
              </Button>
            </div>
          </Space>
        )}
      </Drawer>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               <ShieldAlert color="#ef4444" size={20} />
            </div>
            <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--fk-text-primary)' }}>Raise Dispute Protocol</div>
          </div>
        }
        open={!!disputeModal}
        onCancel={() => setDisputeModal(null)}
        onOk={() => disputeForm.submit()}
        okText="Initialize Dispute"
        okButtonProps={{ danger: true, style: { borderRadius: 10, fontWeight: 800, height: 40 } }}
        cancelButtonProps={{ style: { borderRadius: 10, fontWeight: 700, height: 40 } }}
        forceRender
      >
        <Form form={disputeForm} layout="vertical" onFinish={async (v) => {
          try {
            await createDispute({ transactionId: disputeModal.id, reason: v.reason });
            msg.success('Dispute protocol initialized');
            setDisputeModal(null);
            disputeForm.resetFields();
            load();
          } catch (e) {
            msg.error('Failed to initialize dispute');
          }
        }} style={{ marginTop: 20 }}>
          <div style={{ marginBottom: 24, padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 12, fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500, lineHeight: 1.6, border: '1px solid var(--fk-border)' }}>
            <span style={{ fontWeight: 800, color: 'var(--fk-text-primary)' }}>IMPORTANT:</span> Raising a dispute will freeze node commissions and initiate a manual compliance audit.
          </div>
          <Form.Item name="reason" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '0.5px' }}>DISPUTE RATIONALE</span>} rules={[{ required: true , App: 'Rationale required' }]}>
            <Input.TextArea rows={4} style={{ borderRadius: 12 }} placeholder="e.g. Beneficiary claims non-receipt, Network delivery mismatch..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
