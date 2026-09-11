import React, { useEffect, useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Button, Input, Drawer, Descriptions, Avatar, App } from 'antd';
import { ArrowUpToLine, Clock, Search, FileText, Send, Wallet, RefreshCw, AlertTriangle } from 'lucide-react';
import { getAllAgentWithdrawals, approveAgentWithdrawal, completeAgentWithdrawal, rejectAgentWithdrawal } from '../api';
import { fmtUSD, fmtBDT, usdToBdt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import KpiCard from '@fastkesh/shared/KpiCard.jsx';

const { Text } = Typography;

const STATUS_LABEL = {
  PENDING: 'Pending',
  APPROVED: 'Processing',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
};
const statusColor = (s) =>
  s === 'COMPLETED' ? 'success' : s === 'APPROVED' ? 'warning' : s === 'REJECTED' ? 'error' : 'processing';

export default function AgentWithdrawalManagement() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');

  // Drawer state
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
      message.error("Couldn't load withdrawals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const filteredData = data.filter(d =>
    d.agentName?.toLowerCase().includes(search.toLowerCase()) ||
    d.agentId?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPayouts = data.reduce((acc, curr) => acc + (curr.status === 'COMPLETED' ? curr.amount : 0), 0);
  const pendingCount = data.filter(d => d.status === 'PENDING').length;
  const processingCount = data.filter(d => d.status === 'APPROVED').length;

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await approveAgentWithdrawal(selectedTx.id);
      message.success('Withdrawal approved.');
      setIsDrawerOpen(false);
      loadData();
    } catch (e) {
      message.error("Couldn't approve that withdrawal");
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
      message.error("Couldn't complete that withdrawal");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason) return message.warning('Please provide a reason for rejection');
    setActionLoading(true);
    try {
      await rejectAgentWithdrawal(selectedTx.id, rejectReason);
      message.success('Withdrawal rejected and refunded');
      setIsDrawerOpen(false);
      setRejectReason('');
      loadData();
    } catch (e) {
      message.error(e.message || "Couldn't reject that withdrawal");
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
             <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)' }}>{text || 'Unknown agent'}</div>
             <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>ID: {record.agentId.substring(0, 8)}…</div>
          </div>
        </div>
      )
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (amount) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>{fmtUSD(amount)}</div>
          <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 600 }}>≈ {fmtBDT(usdToBdt(amount))}</div>
        </div>
      )
    },
    {
      title: 'Payout',
      key: 'details',
      render: (_, record) => (
        <div>
           <Tag color="blue" style={{ borderRadius: 6, fontWeight: 600, marginBottom: 4 }}>{record.payoutMethod || 'BANK'}</Tag>
           <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{record.accountDetails || 'N/A'}</div>
        </div>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={statusColor(status)} style={{ borderRadius: 6, fontWeight: 600 }}>{STATUS_LABEL[status] || status}</Tag>
      )
    },
    {
      title: 'Requested',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <div style={{ fontSize: 13, color: 'var(--fk-text-muted)' }}>{dayjs(date).format('MMM DD, YYYY')}</div>
    },
    {
      title: '',
      align: 'right',
      key: 'actions',
      render: (_, record) => {
        const actionable = record.status === 'PENDING' || record.status === 'APPROVED';
        return (
          <Button size="small" type={actionable ? 'primary' : 'default'} onClick={() => openDrawer(record)} style={{ borderRadius: 6, fontWeight: 600 }}>
            {actionable ? 'Review' : 'View'}
          </Button>
        );
      }
    }
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Agent withdrawals</h1>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Review and process commission payout requests from agents.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={loadData} loading={loading}>Refresh</Button>
          <Button type="primary" icon={<FileText size={14} />}>Export</Button>
        </Space>
      </div>

      {/* ── Stats row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <KpiCard
            title="Total dispatched"
            value={fmtUSD(totalPayouts)}
            icon={Wallet}
            iconBg="var(--fk-success-soft)"
            iconColor="var(--fk-success)"
            subValue={`≈ ${fmtBDT(usdToBdt(totalPayouts))}`}
          />
        </Col>
        <Col xs={24} sm={8}><KpiCard title="Pending review" value={pendingCount} icon={Clock} iconBg="var(--fk-info-soft)" iconColor="var(--fk-info)" /></Col>
        <Col xs={24} sm={8}><KpiCard title="Awaiting dispatch" value={processingCount} icon={Send} iconBg="var(--fk-warning-soft)" iconColor="var(--fk-warning)" /></Col>
      </Row>

      {/* ── Data table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Input
             placeholder="Search by agent name or ID"
             prefix={<Search size={14} color="var(--fk-text-muted)" />}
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

      {/* ── Review drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}><ArrowUpToLine size={18} color="var(--fk-text-secondary)" /> Withdrawal request</span>}
        placement="right"
        width={500}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        {selectedTx && (
          <div>
            <div style={{ padding: 16, background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border)', marginBottom: 24 }}>
               <Descriptions size="small" column={1} labelStyle={{ fontWeight: 600, color: 'var(--fk-text-muted)' }}>
                 <Descriptions.Item label="Agent"><span style={{ fontWeight: 600 }}>{selectedTx.agentName}</span></Descriptions.Item>
                 <Descriptions.Item label="Amount">
                   <span style={{ fontWeight: 700, color: 'var(--fk-text-primary)', fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>
                     {new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedTx.currency || 'USD' }).format(selectedTx.amount)}
                   </span>
                 </Descriptions.Item>
                 <Descriptions.Item label="Payout method"><Tag color="blue">{selectedTx.payoutMethod || 'BANK'}</Tag></Descriptions.Item>
                 <Descriptions.Item label="Account"><span style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-primary)' }}>{selectedTx.accountDetails}</span></Descriptions.Item>
                 <Descriptions.Item label="Requested">{dayjs(selectedTx.createdAt).format('MMMM DD, YYYY - HH:mm')}</Descriptions.Item>
                 <Descriptions.Item label="Status">
                   <Tag color={statusColor(selectedTx.status)}>{STATUS_LABEL[selectedTx.status] || selectedTx.status}</Tag>
                 </Descriptions.Item>
               </Descriptions>
            </div>

            {selectedTx.status === 'PENDING' && (
              <div>
                <div style={{ padding: '16px', background: 'var(--fk-info-soft)', borderRadius: 8, display: 'flex', gap: 12, marginBottom: 24 }}>
                  <AlertTriangle color="var(--fk-info)" size={24} style={{ flexShrink: 0 }} />
                  <div>
                    <Text strong style={{ color: 'var(--fk-info)', fontSize: 14 }}>Before you approve</Text>
                    <div style={{ fontSize: 13, color: 'var(--fk-text-secondary)', marginTop: 4 }}>
                      Approving locks the funds and moves this request to the processing queue. Send the funds from your bank portal before marking it as sent.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
                  <Button type="primary" style={{ flex: 1, height: 44, fontWeight: 600, borderRadius: 8 }} onClick={handleApprove} loading={actionLoading}>
                    Approve
                  </Button>
                </div>
              </div>
            )}

            {selectedTx.status === 'APPROVED' && (
              <div>
                <div style={{ padding: '16px', background: 'var(--fk-warning-soft)', borderRadius: 8, display: 'flex', gap: 12, marginBottom: 24 }}>
                  <Send color="var(--fk-warning)" size={24} style={{ flexShrink: 0 }} />
                  <div>
                    <Text strong style={{ color: 'var(--fk-warning)', fontSize: 14 }}>Send the funds</Text>
                    <div style={{ fontSize: 13, color: 'var(--fk-text-secondary)', marginTop: 4 }}>
                      Send exactly <strong>{selectedTx.amount} {selectedTx.currency}</strong> to the account above, then mark it as sent.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
                  <Button type="primary" style={{ flex: 1, height: 44, fontWeight: 600, borderRadius: 8 }} onClick={handleComplete} loading={actionLoading}>
                    Mark as sent
                  </Button>
                </div>
              </div>
            )}

            {(selectedTx.status === 'PENDING' || selectedTx.status === 'APPROVED') && (
                <div style={{ borderTop: '1px solid var(--fk-border-light)', paddingTop: 24 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 12 }}>Reject & refund</h3>
                  <div style={{ fontSize: 13, color: 'var(--fk-text-muted)', marginBottom: 12 }}>Rejecting returns the funds to the agent's float straight away.</div>
                  <Input.TextArea
                    rows={3}
                    placeholder="Reason for rejecting this withdrawal"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    style={{ borderRadius: 8, marginBottom: 12 }}
                  />
                  <Button danger style={{ width: '100%', fontWeight: 600, borderRadius: 8 }} onClick={handleReject} loading={actionLoading}>
                    Reject withdrawal
                  </Button>
                </div>
            )}

            {selectedTx.status === 'REJECTED' && (
               <div style={{ padding: '16px', background: 'var(--fk-danger-soft)', borderRadius: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--fk-danger)', fontWeight: 600, marginBottom: 4 }}>Rejection reason</div>
                  <div style={{ fontSize: 14, color: 'var(--fk-text-secondary)' }}>{selectedTx.notes || 'No reason provided.'}</div>
               </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
