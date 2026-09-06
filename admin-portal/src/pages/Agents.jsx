import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Avatar, Input, InputNumber, Select, App, Modal, Drawer, Form, Dropdown, Row, Col, Badge, Descriptions, Popconfirm } from 'antd';
import { Plus, Search, MoreHorizontal, Users, MapPin, Activity, CheckCircle, XCircle, Mail, Phone, Wallet, RefreshCw, AlertCircle, Edit3, KeyRound, Pencil, Smartphone } from 'lucide-react';
import { getAgents, createAgent, updateAgent, activateAgent, suspendAgent, resetAgentPassword, getAgentLedger, getAgentDevices, revokeAgentDevice } from '../api';
import { fmtUSD, fmtBDT, usdToBdt, bdtToUsd, fmt } from '@fastkesh/shared/utils.js';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';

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

export default function Agents() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm] = Form.useForm();
  const [adding, setAdding] = useState(false);

  // Drawer State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [ledgerData, setLedgerData] = useState(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(false);

  // Edit State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [editing, setEditing] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getAgents();
      // Backend returns [{ agent: {...}, currentBalance: 0 }]
      const normalizedData = (Array.isArray(res) ? res : []).map(item => ({
        ...(item.agent || item),
        currentBalance: item.currentBalance
      }));
      setData(normalizedData);
    } catch (e) {
      message.error('Failed to load agents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Filtered Data
  const filteredData = data.filter(d => 
    d.fullName?.toLowerCase().includes(search.toLowerCase()) || 
    d.email?.toLowerCase().includes(search.toLowerCase())
  );

  // Stats
  const totalAgents = data.length;
  const activeAgents = data.filter(d => d.status === 'ACTIVE').length;
  const inactiveAgents = totalAgents - activeAgents;

  /* ── Actions ── */
  const handleAddSubmit = async (values) => {
    setAdding(true);
    try {
      const res = await createAgent(values);
      setIsAddOpen(false);
      addForm.resetFields();
      load();
      Modal.success({
        title: 'Agent created',
        width: 500,
        content: (
          <div style={{ marginTop: 16 }}>
            <div style={{ color: 'var(--fk-text-muted)', fontSize: 13, marginBottom: 8 }}>
              Relay this temporary portal password to the agent securely. It is shown only once
              and must be changed on first sign-in.
            </div>
            <code style={{ display: 'block', background: 'var(--fk-surface-2)', padding: '8px 12px', borderRadius: 6, fontSize: 13, wordBreak: 'break-all' }}>{res?.tempPassword || '—'}</code>
          </div>
        ),
      });
    } catch (e) {
      message.error(e.message || 'Failed to create agent. Check required fields.');
    } finally {
      setAdding(false);
    }
  };

  const handleEditSubmit = async (values) => {
    setEditing(true);
    try {
      const updated = await updateAgent(selectedAgent.id, values);
      message.success('Agent updated');
      setIsEditModalOpen(false);
      setSelectedAgent(updated);
      load();
    } catch (e) {
      message.error(e.message || 'Failed to update agent');
    } finally {
      setEditing(false);
    }
  };

  const handleStatusChange = async (id, action) => {
    try {
      if (action === 'activate') await activateAgent(id);
      if (action === 'suspend') await suspendAgent(id);
      if (action === 'resetPassword') {
        const res = await resetAgentPassword(id);
        Modal.success({
          title: 'Temporary Password Issued',
          content: <div style={{ marginTop: 16 }}>
            <div style={{ color: 'var(--fk-text-muted)', fontSize: 13, marginBottom: 8 }}>Relay this to the agent securely. They must change it on first sign-in.</div>
            <code style={{ background: '#f1f5f9', padding: '8px 12px', borderRadius: 6, fontSize: 14, wordBreak: 'break-all' }}>{res.tempPassword}</code>
          </div>,
          width: 500
        });
        return;
      }
      message.success(`Agent ${action}d successfully`);
      load();
    } catch (e) {
      message.error(e.message || `Failed to ${action} agent`);
    }
  };

  const openDrawer = async (agent) => {
    setSelectedAgent(agent);
    setIsDrawerOpen(true);
    setLedgerLoading(true);
    setDevices([]);
    loadDevices(agent.id);
    try {
      const res = await getAgentLedger(agent.id);
      setLedgerData(res);
    } catch (e) {
      setLedgerData(null);
      message.error('Failed to load ledger');
    } finally {
      setLedgerLoading(false);
    }
  };

  const loadDevices = async (agentId) => {
    setDevicesLoading(true);
    try {
      const res = await getAgentDevices(agentId);
      setDevices(Array.isArray(res) ? res : []);
    } catch (e) {
      setDevices([]);
    } finally {
      setDevicesLoading(false);
    }
  };

  const revokeDevice = async (deviceId) => {
    if (!selectedAgent) return;
    try {
      await revokeAgentDevice(selectedAgent.id, deviceId);
      message.success('Device revoked');
      loadDevices(selectedAgent.id);
    } catch (e) {
      message.error(e.message || 'Failed to revoke device');
    }
  };

  const openEditModal = (agent) => {
    const a = agent || selectedAgent;
    if (!a) return;
    setSelectedAgent(a);
    editForm.setFieldsValue({
      fullName: a.fullName,
      email: a.email,
      phone: a.phone,
      countryCode: a.countryCode,
      supportedCurrency: a.supportedCurrency,
      floatLimitUsd: a.floatLimitUsd,
      commissionRate: a.commissionRate ?? 3,
      bkashNumber: a.bkashNumber,
      upiId: a.upiId,
      status: a.status || 'PENDING',
    });
    setIsEditModalOpen(true);
  };

  /* ── Columns ── */
  const columns = [
    {
      title: 'Agent Profile',
      dataIndex: 'fullName',
      render: (t, r) => (
        <Space size={12}>
          <Avatar size={40} src={avatarDataUri(t)} style={{ borderRadius: 8 }} />
          <div>
            <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)', fontSize: 13 }}>{t || 'Unnamed'}</div>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{r.email}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Location & Contact',
      dataIndex: 'countryCode',
      render: (t, r) => (
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-primary)', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
            <MapPin size={12} color="#94a3b8" /> {t || 'Global'} <span style={{ color: 'var(--fk-text-muted)', fontWeight: 400 }}>({r.supportedCurrency || 'USD'})</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
            <Phone size={12} color="#94a3b8" /> {r.phone || '—'}
          </div>
        </div>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s) => {
        const isAct = s === 'ACTIVE';
        return (
          <Tag color={isAct ? 'success' : 'default'} style={{ borderRadius: 4, fontWeight: 600 }}>
             {isAct ? 'ACTIVE' : (s || 'INACTIVE')}
          </Tag>
        );
      }
    },
    {
      title: '',
      align: 'right',
      render: (_, record) => (
        <Dropdown menu={{
          items: [
            { key: 'ledger', label: 'View Ledger', icon: <Activity size={14} />, onClick: () => openDrawer(record) },
            { key: 'edit', label: 'Edit Details', icon: <Pencil size={14} />, onClick: () => openEditModal(record) },
            { key: 'resetPassword', label: 'Reset Portal Password', icon: <KeyRound size={14} />, onClick: () => handleStatusChange(record.id, 'resetPassword') },
            { type: 'divider' },
            record.status !== 'ACTIVE' && { key: 'activate', label: 'Activate Agent', icon: <CheckCircle size={14} />, onClick: () => handleStatusChange(record.id, 'activate') },
            record.status === 'ACTIVE' && { key: 'suspend', label: 'Suspend Agent', icon: <XCircle size={14} />, danger: true, onClick: () => handleStatusChange(record.id, 'suspend') },
          ].filter(Boolean)
        }} trigger={['click']}>
          <Button type="text" icon={<MoreHorizontal size={18} color="#94a3b8" />} />
        </Dropdown>
      )
    }
  ];

  /* ── Ledger Columns ── */
  const ledgerCols = [
    { title: 'Type', dataIndex: 'type', render: t => <Tag>{t}</Tag> },
    { title: 'Amount', dataIndex: 'amount', align: 'right', render: (v, r) => <span style={{ fontWeight: 600 }}>{r.currency === 'BDT' ? fmtBDT(v) : fmtUSD(v)}</span> },
    { title: 'Status', dataIndex: 'status', render: s => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{s}</span> },
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-text-primary)', margin: 0 }}>Agent Network</h1>
          <p style={{ color: 'var(--fk-text-muted)', margin: 0, fontSize: 13 }}>Manage liquidity providers and view ledger activity.</p>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={load} loading={loading}>Refresh</Button>
          <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsAddOpen(true)}>Add Agent</Button>
        </Space>
      </div>

      {/* ── Stats Row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}><KpiCard title="Total Agents" value={totalAgents} icon={Users} iconBg="#f1f5f9" iconColor="#64748b" /></Col>
        <Col span={8}><KpiCard title="Active Operations" value={activeAgents} icon={CheckCircle} iconBg="rgba(0,184,83,0.1)" iconColor="#00b853" /></Col>
        <Col span={8}><KpiCard title="Inactive / Pending" value={inactiveAgents} icon={AlertCircle} iconBg="rgba(245,158,11,0.1)" iconColor="#f59e0b" /></Col>
      </Row>

      {/* ── Data Table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between' }}>
           <Input 
             placeholder="Search by name or email..." 
             prefix={<Search size={14} color="#94a3b8" />} 
             style={{ width: 320, borderRadius: 8 }}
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
          pagination={{ pageSize: 10 }}
        />
      </div>

      {/* ── Add Agent Modal ── */}
      <Modal
        title="Register New Agent"
        open={isAddOpen}
        onCancel={() => { setIsAddOpen(false); addForm.resetFields(); }}
        onOk={() => addForm.submit()}
        confirmLoading={adding}
        okText="Create Agent"
        forceRender
      >
        <Form layout="vertical" form={addForm} onFinish={handleAddSubmit} style={{ marginTop: 20 }}>
          <Form.Item name="fullName" label="Full Name" rules={[{ required: true }]}>
             <Input placeholder="E.g. John Doe" />
          </Form.Item>
          <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email' }]}>
             <Input placeholder="E.g. agent@example.com" prefix={<Mail size={14} color="#94a3b8" />} />
          </Form.Item>
          <Form.Item name="phone" label="Phone Number">
             <Input placeholder="E.g. +1 555 123 4567" prefix={<Phone size={14} color="#94a3b8" />} />
          </Form.Item>
          <Form.Item name="bkashNumber" label="bKash Number (Bangladesh)">
            <Input placeholder="E.g. +88017..." />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="countryCode" label="Country Code" rules={[{ required: true }]}>
                <Input placeholder="E.g. BD" maxLength={2} style={{ textTransform: 'uppercase' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="supportedCurrency" label="Currency" rules={[{ required: true }]}>
                <Input placeholder="E.g. BDT" maxLength={3} style={{ textTransform: 'uppercase' }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* ── Edit Agent Modal ── */}
      <Modal
        title={`Edit Agent${selectedAgent ? ` — ${selectedAgent.fullName}` : ''}`}
        open={isEditModalOpen}
        onCancel={() => { setIsEditModalOpen(false); editForm.resetFields(); }}
        onOk={() => editForm.submit()}
        confirmLoading={editing}
        okText="Save Changes"
        width={560}
        forceRender
      >
        <Form layout="vertical" form={editForm} onFinish={handleEditSubmit} style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="fullName" label="Full Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="email" label="Email (portal login)" rules={[{ required: true, type: 'email' }]}>
                <Input prefix={<Mail size={14} color="#94a3b8" />} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="phone" label="Phone">
                <Input prefix={<Phone size={14} color="#94a3b8" />} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="countryCode" label="Country">
                <Input maxLength={2} style={{ textTransform: 'uppercase' }} placeholder="BD" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="supportedCurrency" label="Currency">
                <Input maxLength={3} style={{ textTransform: 'uppercase' }} placeholder="BDT" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="floatLimitUsd" label="Float Limit (USD)" rules={[{ required: true }]}>
                <InputNumber min={0} step={100} style={{ width: '100%' }} prefix="$" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="commissionRate" label="Commission Rate (%)">
                <InputNumber min={0} max={100} step={0.5} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="status" label="Status">
                <Select options={['PENDING', 'ACTIVE', 'SUSPENDED'].map(v => ({ value: v, label: v }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="bkashNumber" label="bKash Number">
                <Input placeholder="E.g. +880 1711 223344" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="upiId" label="UPI ID">
                <Input placeholder="name@bank" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* ── Activity Drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 700 }}>Agent Profile & Ledger</span>}
        placement="right"
        width={500}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
        extra={
          <Button icon={<Edit3 size={14} />} onClick={() => openEditModal(selectedAgent)} size="small">
            Edit Details
          </Button>
        }
      >
        {selectedAgent && (
          <div>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 24, padding: 16, background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border-light)' }}>
              <Avatar size={56} src={avatarDataUri(selectedAgent.fullName)} style={{ borderRadius: 12 }} />
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{selectedAgent.fullName}</div>
                <div style={{ fontSize: 13, color: 'var(--fk-text-muted)' }}>{selectedAgent.email}</div>
                <Tag color={selectedAgent.status === 'ACTIVE' ? 'success' : 'default'} style={{ marginTop: 8 }}>
                  {selectedAgent.status || 'INACTIVE'}
                </Tag>
              </div>
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, borderBottom: '1px solid var(--fk-border-light)', paddingBottom: 8 }}>Agent Configuration</h3>
            <Descriptions column={1} size="small" bordered style={{ marginBottom: 24 }}>
               <Descriptions.Item label="Settlement Float (USD)">
                 <div>
                   <div style={{ fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtUSD(selectedAgent.currentBalance)}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtBDT(usdToBdt(selectedAgent.currentBalance))}</div>
                 </div>
               </Descriptions.Item>
               <Descriptions.Item label="Operational Float (BDT)">
                 <div>
                   <div style={{ fontWeight: 800, color: 'var(--fk-primary)' }}>{fmtBDT(ledgerData?.balances?.BDT)}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtUSD(bdtToUsd(ledgerData?.balances?.BDT))}</div>
                 </div>
               </Descriptions.Item>
               <Descriptions.Item label="Float Limit (USD)">
                 <span style={{ fontWeight: 600 }}>{fmtUSD(selectedAgent.floatLimitUsd)}</span>
               </Descriptions.Item>
               <Descriptions.Item label="Unique Reference">{selectedAgent.uniqueReference || 'N/A'}</Descriptions.Item>
               <Descriptions.Item label="bKash No.">{selectedAgent.bkashNumber || 'Not set'}</Descriptions.Item>
               <Descriptions.Item label="Commission Rate">
                 <Tag color="orange">{selectedAgent.commissionRate || 3.00}%</Tag>
               </Descriptions.Item>
            </Descriptions>

            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, borderBottom: '1px solid var(--fk-border-light)', paddingBottom: 8 }}>Recent Ledger Activity</h3>
            <Table
               dataSource={ledgerData?.transactions || []}
               columns={ledgerCols}
               loading={ledgerLoading}
               size="small"
               pagination={false}
               rowKey="id"
            />

            <h3 style={{ fontSize: 14, fontWeight: 700, margin: '28px 0 16px', borderBottom: '1px solid var(--fk-border-light)', paddingBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Smartphone size={15} /> SMS Forwarder Devices
            </h3>
            <Table
               dataSource={devices}
               loading={devicesLoading}
               size="small"
               pagination={false}
               rowKey="id"
               locale={{ emptyText: 'No forwarder devices registered.' }}
               columns={[
                 { title: 'Device', dataIndex: 'label', render: (v) => v || '—' },
                 { title: 'Status', dataIndex: 'revoked', width: 90,
                   render: (r) => r ? <Tag>Revoked</Tag> : <Tag color="success">Active</Tag> },
                 { title: 'Last seen', dataIndex: 'lastSeenAt', width: 130,
                   render: (v) => <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{v ? fmt(v) : 'never'}</span> },
                 { title: '', key: 'act', width: 80, align: 'right',
                   render: (_, r) => r.revoked ? null : (
                     <Popconfirm title="Revoke this device?" description="Its token stops working immediately."
                                 okText="Revoke" okButtonProps={{ danger: true }} onConfirm={() => revokeDevice(r.id)}>
                       <Button size="small" type="text" danger>Revoke</Button>
                     </Popconfirm>
                   ) },
               ]}
            />
          </div>
        )}
      </Drawer>
    </div>
  );
}
