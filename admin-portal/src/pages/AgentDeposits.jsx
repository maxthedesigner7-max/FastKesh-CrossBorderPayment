import React, { useEffect, useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Button, Input, Drawer, Descriptions, Upload, App } from 'antd';
import { ArrowDownToLine, CheckCircle2, XCircle, Clock, Search, FileText, Banknote, RefreshCw, Info, AlertTriangle, Upload as UploadIcon } from 'lucide-react';
import { getDeposits, approveDeposit, rejectDeposit, uploadBankStatement } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd, usdToBdt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

/* ── KPI Card Component ── */
function KpiCard({ title, value, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="fk-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, marginBottom: 4 }}>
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

export default function AgentDeposits() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');
  
  // Drawer State
  const [selectedTx, setSelectedTx] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getDeposits();
      setData(Array.isArray(res) ? res : []);
    } catch (e) {
      message.error('Failed to load deposits');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // Filtered Data
  const filteredData = data.filter(d => 
    d.agentReference?.toLowerCase().includes(search.toLowerCase()) || 
    d.bankTxnId?.toLowerCase().includes(search.toLowerCase())
  );

  // Stats
  const totalVolume = data.reduce((acc, curr) => acc + (curr.status === 'APPROVED' ? curr.amount : 0), 0);
  const pendingCount = data.filter(d => d.status === 'PENDING').length;
  const autoMatchedCount = data.filter(d => d.status === 'MATCHED').length;

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await approveDeposit(selectedTx.id);
      message.success('Deposit approved and agent float credited');
      setIsDrawerOpen(false);
      loadData();
    } catch (e) {
      message.error('Approval failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason) return message.warning('Please provide a reason for rejection');
    setActionLoading(true);
    try {
      await rejectDeposit(selectedTx.id, rejectReason);
      message.success('Deposit rejected');
      setIsDrawerOpen(false);
      setRejectReason('');
      loadData();
    } catch (e) {
      message.error('Rejection failed');
    } finally {
      setActionLoading(false);
    }
  };

  const openDrawer = (record) => {
    setSelectedTx(record);
    setRejectReason('');
    setIsDrawerOpen(true);
  };

  const columns = [
    {
      title: 'Agent & Reference',
      dataIndex: 'agentReference',
      key: 'agentReference',
      render: (text) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ padding: 8, background: 'var(--fk-surface-2)', borderRadius: 8, border: '1px solid var(--fk-border-light)' }}>
            <Banknote size={16} color="#0f172a" />
          </div>
          <div>
             <div style={{ fontWeight: 700, color: 'var(--fk-text-primary)' }}>{text || 'Unknown'}</div>
             <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Bank Txn: {selectedTx?.bankTxnId || 'Pending'}</div>
          </div>
        </div>
      )
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (amount, record) => {
        const isBdt = record.currency === 'BDT';
        return (
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--fk-text-primary)' }}>
              {isBdt ? fmtBDT(amount) : fmtUSD(amount)}
            </div>
            <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 700 }}>
              ≈ {isBdt ? fmtUSD(bdtToUsd(amount)) : fmtBDT(usdToBdt(amount))}
            </div>
          </div>
        );
      }
    },
    {
      title: 'Date Submitted',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <div style={{ fontSize: 13, color: 'var(--fk-text-muted)' }}>{dayjs(date).format('MMM DD, YYYY · HH:mm')}</div>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color = 'default';
        if (status === 'APPROVED') color = 'success';
        if (status === 'PENDING') color = 'warning';
        if (status === 'REJECTED') color = 'error';
        if (status === 'MATCHED') color = 'processing';
        
        return <Tag color={color} style={{ borderRadius: 4, fontWeight: 700 }}>{status}</Tag>;
      }
    },
    {
      title: '',
      align: 'right',
      key: 'actions',
      render: (_, record) => (
        <Button size="small" type={record.status === 'PENDING' ? 'primary' : 'default'} onClick={() => openDrawer(record)} style={{ borderRadius: 6, fontWeight: 600 }}>
          {record.status === 'PENDING' ? 'Review' : 'View Details'}
        </Button>
      )
    }
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 20 }}>Agent Deposits</Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Verify bank statements and approve agent float collateral.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={loadData} loading={loading}>Refresh Queue</Button>
          <Upload
            showUploadList={false}
            beforeUpload={(file) => {
              const formData = new FormData();
              formData.append('file', file);
              uploadBankStatement(formData)
                .then(res => {
                  message.success(`Reconciliation Complete: ${res.matchedCount} matched, ${res.unmatchedCount} pending review`);
                  loadData();
                })
                .catch(err => message.error(err.message));
              return false; // Prevent auto-upload by antd
            }}
          >
            <Button type="primary" icon={<UploadIcon size={14} />} style={{ background: '#6366f1', borderColor: '#6366f1' }}>Bulk Statement Upload</Button>
          </Upload>
          <Button ghost icon={<FileText size={14} />} style={{ color: '#6366f1', borderColor: '#6366f1' }}>Export Report</Button>
        </Space>
      </div>

      {/* ── Stats Row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Total Approved Inflow</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-success)' }}>{fmtBDT(data.reduce((acc, curr) => acc + (curr.status === 'APPROVED' ? (curr.currency === 'BDT' ? parseFloat(curr.amount) : usdToBdt(curr.amount)) : 0), 0))}</span>
                <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(data.reduce((acc, curr) => acc + (curr.status === 'APPROVED' ? (curr.currency === 'BDT' ? bdtToUsd(curr.amount) : parseFloat(curr.amount)) : 0), 0))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--fk-success-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ArrowDownToLine size={20} color="var(--fk-success)" />
            </div>
          </div>
        </Col>
        <Col span={8}><KpiCard title="Pending Review" value={pendingCount} icon={Clock} iconBg="rgba(245,158,11,0.1)" iconColor="var(--fk-warning)" /></Col>
        <Col span={8}><KpiCard title="Auto-Matched" value={autoMatchedCount} icon={CheckCircle2} iconBg="#eff6ff" iconColor="var(--fk-info)" /></Col>
      </Row>

      {/* ── Data Table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Input 
             placeholder="Search by Reference or Bank ID..." 
             prefix={<Search size={14} color="#94a3b8" />} 
             style={{ width: 340, borderRadius: 8 }}
             value={search}
             onChange={e => setSearch(e.target.value)}
             allowClear
           />
        </div>
        <Table 
          columns={columns} 
          dataSource={filteredData} 
          loading={loading} 
          rowKey="id"
          pagination={{ pageSize: 15 }}
          size="small"
        />
      </div>

      {/* ── Review Drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}><Info size={18} color="var(--fk-info)" /> Deposit Verification</span>}
        placement="right"
        width={500}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        {selectedTx && (
          <div>
            <div style={{ padding: 16, background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border)', marginBottom: 24 }}>
               <Descriptions size="small" column={1} labelStyle={{ fontWeight: 600, color: 'var(--fk-text-muted)' }}>
                 <Descriptions.Item label="Agent Reference"><span style={{ fontWeight: 700 }}>{selectedTx.agentReference}</span></Descriptions.Item>
                 <Descriptions.Item label="Bank Txn ID"><span style={{ fontFamily: 'var(--fk-font-mono)' }}>{selectedTx.bankTxnId || 'N/A'}</span></Descriptions.Item>
                 <Descriptions.Item label="Amount">
                   <span style={{ fontWeight: 800, color: 'var(--fk-success)', fontSize: 16 }}>
                     {new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedTx.currency || 'USD' }).format(selectedTx.amount)}
                   </span>
                 </Descriptions.Item>
                 <Descriptions.Item label="Date Submitted">{dayjs(selectedTx.createdAt).format('MMMM DD, YYYY - HH:mm')}</Descriptions.Item>
                 <Descriptions.Item label="Current Status">
                   <Tag color={selectedTx.status === 'APPROVED' ? 'success' : selectedTx.status === 'REJECTED' ? 'error' : 'warning'}>
                     {selectedTx.status}
                   </Tag>
                 </Descriptions.Item>
               </Descriptions>
            </div>

            {selectedTx.status === 'PENDING' && (
              <div>
                <div style={{ padding: '16px', background: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe', display: 'flex', gap: 12, marginBottom: 24 }}>
                  <AlertTriangle color="var(--fk-info)" size={24} style={{ flexShrink: 0 }} />
                  <div>
                    <Text strong style={{ color: '#1e3a8a', fontSize: 14 }}>Ledger Impact</Text>
                    <div style={{ fontSize: 13, color: '#1d4ed8', marginTop: 4 }}>
                      Approving this deposit will automatically credit the agent's float balance by exactly <strong>{selectedTx.amount} {selectedTx.currency || 'USD'}</strong>, allowing them to instantly service more transactions.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
                  <Button type="primary" style={{ flex: 1, height: 44, fontWeight: 700, borderRadius: 8 }} onClick={handleApprove} loading={actionLoading}>
                    Approve & Credit Agent
                  </Button>
                </div>

                <div style={{ borderTop: '1px solid var(--fk-border-light)', paddingTop: 24 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 12 }}>Reject Deposit</h3>
                  <Input.TextArea 
                    rows={3} 
                    placeholder="Provide a reason for rejecting this deposit (e.g. Reference mismatch)..." 
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    style={{ borderRadius: 8, marginBottom: 12 }}
                  />
                  <Button danger style={{ width: '100%', fontWeight: 600, borderRadius: 8 }} onClick={handleReject} loading={actionLoading}>
                    Reject Deposit
                  </Button>
                </div>
              </div>
            )}
            
            {selectedTx.status === 'REJECTED' && (
               <div style={{ padding: '16px', background: '#fef2f2', borderRadius: 8, border: '1px solid #fecaca' }}>
                  <div style={{ fontSize: 12, color: '#b91c1c', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Rejection Reason</div>
                  <div style={{ fontSize: 14, color: '#991b1b' }}>{selectedTx.rejectionReason || 'No reason provided.'}</div>
               </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
