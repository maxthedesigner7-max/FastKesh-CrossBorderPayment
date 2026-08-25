import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Avatar, Input, App, Modal, Drawer, Form, Dropdown, Row, Col, Descriptions, Badge } from 'antd';
import { Plus, Search, MoreHorizontal, Store, Globe, CheckCircle, XCircle, Mail, Phone, Activity, RefreshCw, AlertCircle, Key, ShieldCheck, Link2, Eye } from 'lucide-react';
import { getMerchants, createMerchant, approveKyc, suspendMerchant, regenApiKey, getMerchant, updateWebhookUrl, getMerchantWebhookLogs } from '../api';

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

export default function Merchants() {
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
  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const [merchantDetails, setMerchantDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  
  // Webhook State
  const [webhookEdit, setWebhookEdit] = useState('');
  const [webhookSaving, setWebhookSaving] = useState(false);
  const [webhookLogs, setWebhookLogs] = useState([]);
  const [webhookLogsLoading, setWebhookLogsLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getMerchants();
      setData(Array.isArray(res) ? res : []);
    } catch (e) {
      message.error('Failed to load merchants');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Filtered Data
  const filteredData = data.filter(d => 
    d.businessName?.toLowerCase().includes(search.toLowerCase()) || 
    d.contactEmail?.toLowerCase().includes(search.toLowerCase())
  );

  // Stats
  const totalMerchants = data.length;
  const activeMerchants = data.filter(d => d.isActive || d.status === 'ACTIVE').length;
  const suspendedMerchants = totalMerchants - activeMerchants;

  /* ── Actions ── */
  const handleAddSubmit = async (values) => {
    setAdding(true);
    try {
      await createMerchant(values);
      message.success('Merchant created successfully');
      setIsAddOpen(false);
      addForm.resetFields();
      load();
    } catch (e) {
      message.error(e.message || 'Failed to create merchant. Check required fields.');
    } finally {
      setAdding(false);
    }
  };

  const handleAction = async (id, actionType) => {
    try {
      if (actionType === 'approveKyc') await approveKyc(id);
      if (actionType === 'suspend') await suspendMerchant(id);
      if (actionType === 'regenKey') {
        const res = await regenApiKey(id);
        Modal.success({
           title: 'API Key Regenerated',
           content: <div style={{marginTop: 16}}>
             <div style={{color: '#64748b', fontSize: 13, marginBottom: 8}}>Please provide this key to the merchant securely. It will not be shown again.</div>
             <code style={{background: '#f1f5f9', padding: '8px 12px', borderRadius: 6, fontSize: 14, wordBreak: 'break-all'}}>{res.apiKey}</code>
           </div>,
           width: 500
        });
      }
      message.success(`Action completed successfully`);
      if (isDrawerOpen && selectedMerchant?.id === id) {
         openDrawer(selectedMerchant); // Refresh drawer
      }
      load();
    } catch (e) {
      message.error(`Action failed`);
    }
  };

  const handleWebhookSave = async () => {
    if (!selectedMerchant) return;
    setWebhookSaving(true);
    try {
      await updateWebhookUrl(selectedMerchant.id, webhookEdit);
      message.success('Webhook URL updated');
      openDrawer(selectedMerchant); // Refresh details
    } catch (e) {
      message.error('Failed to update Webhook URL');
    } finally {
      setWebhookSaving(false);
    }
  };

  const openDrawer = async (merchant) => {
    setSelectedMerchant(merchant);
    setIsDrawerOpen(true);
    setDetailLoading(true);
    setWebhookLogsLoading(true);
    try {
      const res = await getMerchant(merchant.id);
      setMerchantDetails(res);
      setWebhookEdit(res?.webhookUrl || '');
      
      const logs = await getMerchantWebhookLogs(merchant.id);
      setWebhookLogs(Array.isArray(logs) ? logs : []);
    } catch (e) {
      setMerchantDetails(null);
      setWebhookLogs([]);
      message.error('Failed to load details');
    } finally {
      setDetailLoading(false);
      setWebhookLogsLoading(false);
    }
  };

  /* ── Columns ── */
  const columns = [
    {
      title: 'Merchant Partner',
      dataIndex: 'businessName',
      render: (t, r) => (
        <Space size={12}>
          <Avatar size={40} src={`https://api.dicebear.com/7.x/initials/svg?seed=${t}&backgroundColor=f1f5f9`} style={{ borderRadius: 8 }} />
          <div>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 13 }}>{t || 'Unnamed'}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{r.contactEmail}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Sector',
      dataIndex: 'website',
      render: (t) => <Tag style={{ borderRadius: 4, fontWeight: 600 }}>{t ? 'ONLINE' : 'GENERAL'}</Tag>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s) => {
        const active = s === 'ACTIVE';
        return (
          <Tag color={active ? 'success' : 'error'} style={{ borderRadius: 4, fontWeight: 600 }}>
            {active ? 'ACTIVE' : 'SUSPENDED'}
          </Tag>
        )
      }
    },
    {
      title: '',
      align: 'right',
      render: (_, record) => (
        <Dropdown menu={{
          items: [
            { key: 'view', label: 'View Profile', icon: <Store size={14} />, onClick: () => openDrawer(record) },
            { type: 'divider' },
            !record.kycVerified && { key: 'approveKyc', label: 'Approve KYC', icon: <ShieldCheck size={14} />, onClick: () => handleAction(record.id, 'approveKyc') },
            { key: 'regenKey', label: 'Regenerate API Key', icon: <Key size={14} />, onClick: () => handleAction(record.id, 'regenKey') },
            { type: 'divider' },
            (record.isActive || record.status === 'ACTIVE') && { key: 'suspend', label: 'Suspend Merchant', icon: <XCircle size={14} />, danger: true, onClick: () => handleAction(record.id, 'suspend') },
          ].filter(Boolean)
        }} trigger={['click']}>
          <Button type="text" icon={<MoreHorizontal size={18} color="#94a3b8" />} />
        </Dropdown>
      )
    }
  ];

  /* ── Webhook Logs Columns ── */
  const webhookCols = [
    { title: 'Status', dataIndex: 'status', render: s => <Tag color={s === 'DELIVERED' ? 'success' : s === 'FAILED' ? 'error' : 'default'}>{s}</Tag> },
    { title: 'Attempt', dataIndex: 'attempts', align: 'center', render: v => <span style={{ fontSize: 12 }}>{v}/5</span> },
    { title: 'Time', dataIndex: 'createdAt', render: v => <span style={{ fontSize: 11, color: '#64748b' }}>{new Date(v).toLocaleString()}</span> },
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: 0 }}>Merchant Registry</h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: 13 }}>Manage global business partners and corridors.</p>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={load} loading={loading}>Refresh</Button>
          <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsAddOpen(true)}>Add Merchant</Button>
        </Space>
      </div>

      {/* ── Stats Row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}><KpiCard title="Total Merchants" value={totalMerchants} icon={Store} iconBg="#f1f5f9" iconColor="#64748b" /></Col>
        <Col span={8}><KpiCard title="Active Partners" value={activeMerchants} icon={CheckCircle} iconBg="rgba(0,184,83,0.1)" iconColor="#00b853" /></Col>
        <Col span={8}><KpiCard title="Suspended / Pending" value={suspendedMerchants} icon={AlertCircle} iconBg="rgba(239,68,68,0.1)" iconColor="#ef4444" /></Col>
      </Row>

      {/* ── Data Table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}>
           <Input 
             placeholder="Search by business name or email..." 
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

      {/* ── Add Merchant Modal ── */}
      <Modal
        title="Register New Merchant"
        open={isAddOpen}
        onCancel={() => { setIsAddOpen(false); addForm.resetFields(); }}
        onOk={() => addForm.submit()}
        confirmLoading={adding}
        okText="Create Merchant"
        forceRender
      >
        <Form layout="vertical" form={addForm} onFinish={handleAddSubmit} style={{ marginTop: 20 }}>
          <Form.Item name="businessName" label="Business Name" rules={[{ required: true }]}>
             <Input placeholder="E.g. Acme Corp" />
          </Form.Item>
          <Form.Item name="contactEmail" label="Contact Email" rules={[{ required: true, type: 'email' }]}>
             <Input placeholder="E.g. billing@acmecorp.com" prefix={<Mail size={14} color="#94a3b8" />} />
          </Form.Item>
          <Form.Item name="contactPhone" label="Contact Phone">
             <Input placeholder="E.g. +44 20 7946 0958" prefix={<Phone size={14} color="#94a3b8" />} />
          </Form.Item>
          <Form.Item name="countryCode" label="Operating Country Code">
             <Input placeholder="E.g. GB, US" prefix={<Globe size={14} color="#94a3b8" />} maxLength={2} style={{ textTransform: 'uppercase' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── Activity & Detail Drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 700 }}>Merchant Profile</span>}
        placement="right"
        width={550}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        {selectedMerchant && (
          <div>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 24, padding: 16, background: '#f8fafc', borderRadius: 12, border: '1px solid #f1f5f9' }}>
              <Avatar size={56} src={`https://api.dicebear.com/7.x/initials/svg?seed=${selectedMerchant.businessName}&backgroundColor=00b853&color=fff`} style={{ borderRadius: 12 }} />
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{selectedMerchant.businessName}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>{selectedMerchant.contactEmail}</div>
                <Tag color={selectedMerchant.status === 'ACTIVE' ? 'success' : 'error'} style={{ marginTop: 8 }}>
                  {selectedMerchant.status || 'SUSPENDED'}
                </Tag>
              </div>
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>Company Details</h3>
            
            {detailLoading ? (
               <div style={{ color: '#94a3b8', fontSize: 13, padding: '20px 0' }}>Loading details...</div>
            ) : (
               merchantDetails ? (
                  <Descriptions column={1} size="small" bordered style={{ marginBottom: 24 }}>
                    <Descriptions.Item label="Contact Phone">{merchantDetails.contactPhone || selectedMerchant.contactPhone || 'N/A'}</Descriptions.Item>
                    <Descriptions.Item label="Country">{merchantDetails.countryCode || selectedMerchant.countryCode || 'Global'}</Descriptions.Item>
                    <Descriptions.Item label="KYC Status">
                      <Badge status={merchantDetails.kycVerified ? 'success' : 'warning'} text={merchantDetails.kycVerified ? 'VERIFIED' : 'PENDING'} />
                    </Descriptions.Item>
                    <Descriptions.Item label="Commission Share">
                      <Tag color="blue">{merchantDetails.commissionRate || 90.00}%</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="Payout Fee">
                      <Tag color="purple">{merchantDetails.payoutFeeRate || 0.00}%</Tag>
                    </Descriptions.Item>
                  </Descriptions>
               ) : (
                  <div style={{ color: '#94a3b8', fontSize: 13, padding: '20px 0' }}>Detailed information unavailable.</div>
               )
            )}
            
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>Developer Configuration</h3>
            <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1', marginBottom: 24 }}>
               <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8, fontWeight: 600 }}>Merchant Webhook URL</div>
               <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                 <Input 
                   prefix={<Link2 size={14} color="#94a3b8" />} 
                   placeholder="https://api.merchant.com/webhook"
                   value={webhookEdit}
                   onChange={e => setWebhookEdit(e.target.value)}
                 />
                 <Button type="primary" onClick={handleWebhookSave} loading={webhookSaving}>Save</Button>
               </div>

               <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8, fontWeight: 600 }}>API Credentials</div>
               <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                 <code style={{ fontSize: 13, background: '#fff', padding: '4px 8px', borderRadius: 4, border: '1px solid #e2e8f0', flex: 1 }}>
                   {merchantDetails?.apiKeyHash ? `${merchantDetails.apiKeyPrefix}••••••••` : 'Not generated yet'}
                 </code>
                 <Space>
                   {merchantDetails?.apiKey && (
                     <Button 
                       size="small" 
                       icon={<Eye size={14} />} 
                       onClick={() => {
                         Modal.info({
                           title: 'Merchant API Key',
                           content: (
                             <div style={{ marginTop: 20 }}>
                               <p><strong>Merchant:</strong> {selectedMerchant.businessName}</p>
                               <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                                 <code style={{ wordBreak: 'break-all', fontWeight: 600 }}>{merchantDetails.apiKey}</code>
                               </div>
                             </div>
                           )
                         });
                       }}
                     >
                       View
                     </Button>
                   )}
                   <Button size="small" onClick={() => handleAction(selectedMerchant.id, 'regenKey')}>Regenerate</Button>
                 </Space>
               </div>
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>Webhook Delivery History</h3>
            <Table
               dataSource={webhookLogs}
               columns={webhookCols}
               loading={webhookLogsLoading}
               size="small"
               pagination={{ pageSize: 5 }}
               rowKey="id"
               locale={{ emptyText: 'No webhooks sent yet' }}
            />
          </div>
        )}
      </Drawer>
    </div>
  );
}
