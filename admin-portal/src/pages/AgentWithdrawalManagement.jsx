import React, { useEffect, useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Button, Input, Drawer, Descriptions, Avatar, App } from 'antd';
import { ArrowUpToLine, CheckCircle2, XCircle, Clock, Search, FileText, Send, Wallet, RefreshCw, AlertTriangle, User } from 'lucide-react';
import { getAllAgentWithdrawals, approveAgentWithdrawal, completeAgentWithdrawal, rejectAgentWithdrawal } from '../api';
import { fmtUSD, fmtBDT, usdToBdt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';

const { Title, Text } = Typography;

/* ── KPI Card Component ── */
function KpiCard({ title, value, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="fk-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
            {title}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>{value}</div>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={22} color={iconColor} />
        </div>
      </div>
    </div>
  );
}

export default function AgentWithdrawalManagement() {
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
      const res = await getAllAgentWithdrawals();
      setData(Array.isArray(res) ? res : []);
    } catch (e) {
      message.error('Failed to load withdrawals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // Filtered Data
  const filteredData = data.filter(d => 
    d.agentName?.toLowerCase().includes(search.toLowerCase()) || 
    d.agentId?.toLowerCase().includes(search.toLowerCase())
  );

  // Stats
  const totalPayouts = data.reduce((acc, curr) => acc + (curr.status === 'COMPLETED' ? curr.amount : 0), 0);
  const pendingCount = data.filter(d => d.status === 'PENDING').length;
  const processingCount = data.filter(d => d.status === 'APPROVED').length;

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await approveAgentWithdrawal(selectedTx.id);
      message.success('Withdrawal approved. Ready for dispatch.');
      setIsDrawerOpen(false);
      loadData();
    } catch (e) {
      message.error('Approval failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async () => {
    setActionLoading(true);
    try {
      await completeAgentWithdrawal(selectedTx.id);
      message.success('Withdrawal marked as completed');
      setIsDrawerOpen(false);
      loadData();
    } catch (e) {
      message.error('Completion failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason) return message.warning('Please provide a reason for rejection');
    setActionLoading(true);
    try {
      await rejectAgentWithdrawal(selectedTx.id, { reason: rejectReason });
      message.success('Withdrawal rejected and refunded');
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
      title: 'Agent',
      dataIndex: 'agentName',
      key: 'agentName',
      render: (text, record) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar size={36} src={avatarDataUri(text)} style={{ borderRadius: 8 }} />
          <div>
             <div style={{ fontWeight: 700, color: '#0f172a' }}>{text || 'Unknown Agent'}</div>
             <div style={{ fontSize: 12, color: '#64748b' }}>ID: {record.agentId.substring(0, 8)}...</div>
          </div>
        </div>
      )
    },
    {
      title: 'Amount Requested',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (amount) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>{fmtUSD(amount)}</div>
          <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600 }}>≈ {fmtBDT(usdToBdt(amount))}</div>
        </div>
      )
    },
    {
      title: 'Payout Details',
      key: 'details',
      render: (_, record) => (
        <div>
           <Tag color="geekblue" style={{ borderRadius: 4, fontWeight: 600, marginBottom: 4 }}>{record.payoutMethod || 'BANK'}</Tag>
           <div style={{ fontSize: 12, color: '#64748b' }}>{record.accountDetails || 'N/A'}</div>
        </div>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color = 'default';
        if (status === 'COMPLETED') color = 'success';
        if (status === 'APPROVED') color = 'warning'; // Processing
        if (status === 'PENDING') color = 'processing';
        if (status === 'REJECTED') color = 'error';
        
        return <Tag color={color} style={{ borderRadius: 4, fontWeight: 700 }}>{status === 'APPROVED' ? 'PROCESSING' : status}</Tag>;
      }
    },
    {
      title: 'Requested',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <div style={{ fontSize: 13, color: '#64748b' }}>{dayjs(date).format('MMM DD, YYYY')}</div>
    },
    {
      title: '',
      align: 'right',
      key: 'actions',
      render: (_, record) => (
        <Button size="small" type={record.status === 'PENDING' || record.status === 'APPROVED' ? 'primary' : 'default'} onClick={() => openDrawer(record)} style={{ borderRadius: 6, fontWeight: 600 }}>
          {(record.status === 'PENDING' || record.status === 'APPROVED') ? 'Action Required' : 'View Details'}
        </Button>
      )
    }
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', fontSize: 20 }}>Agent Withdrawals</Title>
          <Text style={{ color: '#64748b', fontSize: 13 }}>Review and process commission payout requests from agents.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={loadData} loading={loading}>Refresh Queue</Button>
          <Button type="primary" icon={<FileText size={14} />}>Export Report</Button>
        </Space>
      </div>

      {/* ── Stats Row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Total Dispatched</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: '#0f172a' }}>{fmtUSD(totalPayouts)}</span>
                <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>/ {fmtBDT(usdToBdt(totalPayouts))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={20} color="#00b853" />
            </div>
          </div>
        </Col>
        <Col span={8}><KpiCard title="Pending Review" value={pendingCount} icon={Clock} iconBg="#eff6ff" iconColor="#3b82f6" /></Col>
        <Col span={8}><KpiCard title="Awaiting Dispatch" value={processingCount} icon={Send} iconBg="rgba(245,158,11,0.1)" iconColor="#f59e0b" /></Col>
      </Row>

      {/* ── Data Table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
           <Input 
             placeholder="Search by Agent Name or ID..." 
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
        title={<span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}><ArrowUpToLine size={18} color="#0f172a" /> Withdrawal Request</span>}
        placement="right"
        width={500}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        {selectedTx && (
          <div>
            <div style={{ padding: 16, background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0', marginBottom: 24 }}>
               <Descriptions size="small" column={1} labelStyle={{ fontWeight: 600, color: '#64748b' }}>
                 <Descriptions.Item label="Agent Name"><span style={{ fontWeight: 700 }}>{selectedTx.agentName}</span></Descriptions.Item>
                 <Descriptions.Item label="Amount Requested">
                   <span style={{ fontWeight: 800, color: '#0f172a', fontSize: 16 }}>
                     {new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedTx.currency || 'USD' }).format(selectedTx.amount)}
                   </span>
                 </Descriptions.Item>
                 <Descriptions.Item label="Payout Method"><Tag color="geekblue">{selectedTx.payoutMethod || 'BANK'}</Tag></Descriptions.Item>
                 <Descriptions.Item label="Account Details"><span style={{ fontFamily: 'var(--fk-font-mono)', color: '#0f172a' }}>{selectedTx.accountDetails}</span></Descriptions.Item>
                 <Descriptions.Item label="Date Requested">{dayjs(selectedTx.createdAt).format('MMMM DD, YYYY - HH:mm')}</Descriptions.Item>
                 <Descriptions.Item label="Current Status">
                   <Tag color={selectedTx.status === 'COMPLETED' ? 'success' : selectedTx.status === 'REJECTED' ? 'error' : selectedTx.status === 'APPROVED' ? 'warning' : 'processing'}>
                     {selectedTx.status === 'APPROVED' ? 'PROCESSING' : selectedTx.status}
                   </Tag>
                 </Descriptions.Item>
               </Descriptions>
            </div>

            {selectedTx.status === 'PENDING' && (
              <div>
                <div style={{ padding: '16px', background: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe', display: 'flex', gap: 12, marginBottom: 24 }}>
                  <AlertTriangle color="#3b82f6" size={24} style={{ flexShrink: 0 }} />
                  <div>
                    <Text strong style={{ color: '#1e3a8a', fontSize: 14 }}>Security Check</Text>
                    <div style={{ fontSize: 13, color: '#1d4ed8', marginTop: 4 }}>
                      Approving this request will lock the funds and move it to the Processing queue. You must manually dispatch the funds via your bank portal before marking it as completed.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
                  <Button type="primary" style={{ flex: 1, height: 44, fontWeight: 700, borderRadius: 8 }} onClick={handleApprove} loading={actionLoading}>
                    Approve for Dispatch
                  </Button>
                </div>
              </div>
            )}

            {selectedTx.status === 'APPROVED' && (
              <div>
                <div style={{ padding: '16px', background: '#fef3c7', borderRadius: 8, border: '1px solid #fde68a', display: 'flex', gap: 12, marginBottom: 24 }}>
                  <Send color="#d97706" size={24} style={{ flexShrink: 0 }} />
                  <div>
                    <Text strong style={{ color: '#92400e', fontSize: 14 }}>Dispatch Required</Text>
                    <div style={{ fontSize: 13, color: '#b45309', marginTop: 4 }}>
                      Please dispatch exactly <strong>{selectedTx.amount} {selectedTx.currency}</strong> to the account details provided above. Once sent, mark as Completed.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
                  <Button type="primary" style={{ flex: 1, height: 44, fontWeight: 700, borderRadius: 8, background: '#00b853', borderColor: '#00b853' }} onClick={handleComplete} loading={actionLoading}>
                    Mark as Funds Sent
                  </Button>
                </div>
              </div>
            )}

            {(selectedTx.status === 'PENDING' || selectedTx.status === 'APPROVED') && (
                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 24 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 12 }}>Reject & Refund</h3>
                  <div style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>Rejecting this withdrawal will immediately return the funds to the agent's float ledger.</div>
                  <Input.TextArea 
                    rows={3} 
                    placeholder="Provide a reason for rejecting this withdrawal..." 
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    style={{ borderRadius: 8, marginBottom: 12 }}
                  />
                  <Button danger style={{ width: '100%', fontWeight: 600, borderRadius: 8 }} onClick={handleReject} loading={actionLoading}>
                    Reject Withdrawal
                  </Button>
                </div>
            )}
            
            {selectedTx.status === 'REJECTED' && (
               <div style={{ padding: '16px', background: '#fef2f2', borderRadius: 8, border: '1px solid #fecaca' }}>
                  <div style={{ fontSize: 12, color: '#b91c1c', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Rejection Reason</div>
                  <div style={{ fontSize: 14, color: '#991b1b' }}>{selectedTx.notes || 'No reason provided.'}</div>
               </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
