import React, { useEffect, useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Button, Input, Drawer, Descriptions, Upload, App } from 'antd';
import { ArrowDownToLine, CheckCircle2, Clock, Search, FileText, Banknote, RefreshCw, Info, AlertTriangle, Upload as UploadIcon } from 'lucide-react';
import { getDeposits, approveDeposit, rejectDeposit, uploadBankStatement } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd, usdToBdt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';
import KpiCard from '@fastkesh/shared/KpiCard.jsx';

const { Text } = Typography;

export default function AgentDeposits() {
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
      const res = await getDeposits();
      setData(Array.isArray(res) ? res : []);
    } catch (e) {
      message.error("Couldn't load deposits");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const filteredData = data.filter(d =>
    d.agentReference?.toLowerCase().includes(search.toLowerCase()) ||
    d.bankTxnId?.toLowerCase().includes(search.toLowerCase())
  );

  const pendingCount = data.filter(d => d.status === 'PENDING').length;
  const autoMatchedCount = data.filter(d => d.status === 'MATCHED').length;
  const approvedBdt = data.reduce((acc, curr) => acc + (curr.status === 'APPROVED' ? (curr.currency === 'BDT' ? parseFloat(curr.amount) : usdToBdt(curr.amount)) : 0), 0);
  const approvedUsd = data.reduce((acc, curr) => acc + (curr.status === 'APPROVED' ? (curr.currency === 'BDT' ? bdtToUsd(curr.amount) : parseFloat(curr.amount)) : 0), 0);

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await approveDeposit(selectedTx.id);
      message.success('Deposit approved. Agent float credited.');
      setIsDrawerOpen(false);
      loadData();
    } catch (e) {
      message.error("Couldn't approve that deposit");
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
      message.error("Couldn't reject that deposit");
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
      title: 'Reference',
      dataIndex: 'agentReference',
      key: 'agentReference',
      render: (text, record) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ padding: 8, background: 'var(--fk-surface-2)', borderRadius: 8, border: '1px solid var(--fk-border-light)' }}>
            <Banknote size={16} color="var(--fk-text-secondary)" />
          </div>
          <div>
             <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)' }}>{text || 'Unknown'}</div>
             <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Bank txn: {record.bankTxnId || 'Pending'}</div>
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
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {isBdt ? fmtBDT(amount) : fmtUSD(amount)}
            </div>
            <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 600 }}>
              ≈ {isBdt ? fmtUSD(bdtToUsd(amount)) : fmtBDT(usdToBdt(amount))}
            </div>
          </div>
        );
      }
    },
    {
      title: 'Submitted',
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

        return <Tag color={color} style={{ borderRadius: 6, fontWeight: 600 }}>{status}</Tag>;
      }
    },
    {
      title: '',
      align: 'right',
      key: 'actions',
      render: (_, record) => (
        <Button size="small" type={record.status === 'PENDING' ? 'primary' : 'default'} onClick={() => openDrawer(record)} style={{ borderRadius: 6, fontWeight: 600 }}>
          {record.status === 'PENDING' ? 'Review' : 'View'}
        </Button>
      )
    }
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Agent deposits</h1>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Verify bank statements and approve agent float collateral.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={loadData} loading={loading}>Refresh</Button>
          <Upload
            showUploadList={false}
            beforeUpload={(file) => {
              const formData = new FormData();
              formData.append('file', file);
              uploadBankStatement(formData)
                .then(res => {
                  message.success(`Statement processed — ${res.matchedCount} matched, ${res.unmatchedCount} pending review`);
                  loadData();
                })
                .catch(err => message.error(err.message));
              return false; // Prevent auto-upload by antd
            }}
          >
            <Button type="primary" icon={<UploadIcon size={14} />}>Upload bank statement</Button>
          </Upload>
          <Button icon={<FileText size={14} />}>Export</Button>
        </Space>
      </div>

      {/* ── Stats row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <KpiCard
            title="Approved inflow"
            value={fmtBDT(approvedBdt)}
            icon={ArrowDownToLine}
            iconBg="var(--fk-success-soft)"
            iconColor="var(--fk-success)"
            subValue={`≈ ${fmtUSD(approvedUsd)}`}
          />
        </Col>
        <Col xs={24} sm={8}><KpiCard title="Pending review" value={pendingCount} icon={Clock} iconBg="var(--fk-warning-soft)" iconColor="var(--fk-warning)" /></Col>
        <Col xs={24} sm={8}><KpiCard title="Auto-matched" value={autoMatchedCount} icon={CheckCircle2} iconBg="var(--fk-info-soft)" iconColor="var(--fk-info)" /></Col>
      </Row>

      {/* ── Data table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Input
             placeholder="Search by reference or bank ID"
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
        title={<span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}><Info size={18} color="var(--fk-info)" /> Deposit verification</span>}
        placement="right"
        width={500}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        {selectedTx && (
          <div>
            <div style={{ padding: 16, background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border)', marginBottom: 24 }}>
               <Descriptions size="small" column={1} labelStyle={{ fontWeight: 600, color: 'var(--fk-text-muted)' }}>
                 <Descriptions.Item label="Reference"><span style={{ fontWeight: 600 }}>{selectedTx.agentReference}</span></Descriptions.Item>
                 <Descriptions.Item label="Bank transaction ID"><span style={{ fontFamily: 'var(--fk-font-mono)' }}>{selectedTx.bankTxnId || 'N/A'}</span></Descriptions.Item>
                 <Descriptions.Item label="Amount">
                   <span style={{ fontWeight: 700, color: 'var(--fk-success)', fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>
                     {new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedTx.currency || 'USD' }).format(selectedTx.amount)}
                   </span>
                 </Descriptions.Item>
                 <Descriptions.Item label="Submitted">{dayjs(selectedTx.createdAt).format('MMMM DD, YYYY - HH:mm')}</Descriptions.Item>
                 <Descriptions.Item label="Status">
                   <Tag color={selectedTx.status === 'APPROVED' ? 'success' : selectedTx.status === 'REJECTED' ? 'error' : 'warning'}>
                     {selectedTx.status}
                   </Tag>
                 </Descriptions.Item>
               </Descriptions>
            </div>

            {selectedTx.status === 'PENDING' && (
              <div>
                <div style={{ padding: '16px', background: 'var(--fk-info-soft)', borderRadius: 8, display: 'flex', gap: 12, marginBottom: 24 }}>
                  <AlertTriangle color="var(--fk-info)" size={24} style={{ flexShrink: 0 }} />
                  <div>
                    <Text strong style={{ color: 'var(--fk-info)', fontSize: 14 }}>What happens</Text>
                    <div style={{ fontSize: 13, color: 'var(--fk-text-secondary)', marginTop: 4 }}>
                      Approving credits the agent's float by exactly <strong>{selectedTx.amount} {selectedTx.currency || 'USD'}</strong>, so they can service more transactions right away.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
                  <Button type="primary" style={{ flex: 1, height: 44, fontWeight: 600, borderRadius: 8 }} onClick={handleApprove} loading={actionLoading}>
                    Approve & credit float
                  </Button>
                </div>

                <div style={{ borderTop: '1px solid var(--fk-border-light)', paddingTop: 24 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 12 }}>Reject deposit</h3>
                  <Input.TextArea
                    rows={3}
                    placeholder="Reason for rejecting this deposit (e.g. reference mismatch)"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    style={{ borderRadius: 8, marginBottom: 12 }}
                  />
                  <Button danger style={{ width: '100%', fontWeight: 600, borderRadius: 8 }} onClick={handleReject} loading={actionLoading}>
                    Reject deposit
                  </Button>
                </div>
              </div>
            )}

            {selectedTx.status === 'REJECTED' && (
               <div style={{ padding: '16px', background: 'var(--fk-danger-soft)', borderRadius: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--fk-danger)', fontWeight: 600, marginBottom: 4 }}>Rejection reason</div>
                  <div style={{ fontSize: 14, color: 'var(--fk-text-secondary)' }}>{selectedTx.rejectionReason || 'No reason provided.'}</div>
               </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
