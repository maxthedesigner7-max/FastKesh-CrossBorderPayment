import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Avatar, Input, InputNumber, Select, Switch, App, Modal, Drawer, Form, Dropdown, Row, Col, Descriptions, Badge } from 'antd';
import { Plus, Search, MoreHorizontal, Store, Globe, CheckCircle, XCircle, Mail, Phone, RefreshCw, AlertCircle, Key, KeyRound, ShieldCheck, Link2, Eye, Pencil } from 'lucide-react';
import { getMerchants, createMerchant, updateMerchant, activateMerchant, resetMerchantPassword, approveKyc, suspendMerchant, regenApiKey, getMerchant, updateWebhookUrl, getMerchantWebhookLogs } from '../api';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import KpiCard from '@fastkesh/shared/KpiCard.jsx';

export default function Merchants() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm] = Form.useForm();
  const [adding, setAdding] = useState(false);

  // Edit state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [editing, setEditing] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const [merchantDetails, setMerchantDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Webhook state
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
      message.error("Couldn't load merchants");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredData = data.filter(d =>
    d.businessName?.toLowerCase().includes(search.toLowerCase()) ||
    d.contactEmail?.toLowerCase().includes(search.toLowerCase())
  );

  const totalMerchants = data.length;
  const activeMerchants = data.filter(d => d.isActive || d.status === 'ACTIVE').length;
  const suspendedMerchants = totalMerchants - activeMerchants;

  /* ── Actions ── */
  const handleAddSubmit = async (values) => {
    setAdding(true);
    try {
      const res = await createMerchant(values);
      setIsAddOpen(false);
      addForm.resetFields();
      load();
      Modal.success({
        title: 'Merchant created',
        width: 520,
        content: (
          <div style={{ marginTop: 16 }}>
            <div style={{ color: 'var(--fk-text-muted)', fontSize: 13, marginBottom: 12 }}>
              Share these with the merchant securely. Neither is shown again — the portal password
              must be changed on first sign-in.
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>API key</div>
            <code style={{ display: 'block', background: 'var(--fk-surface-2)', padding: '8px 12px', borderRadius: 6, fontSize: 13, wordBreak: 'break-all', marginBottom: 12 }}>{res?.apiKey || '—'}</code>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Temporary portal password</div>
            <code style={{ display: 'block', background: 'var(--fk-surface-2)', padding: '8px 12px', borderRadius: 6, fontSize: 13, wordBreak: 'break-all' }}>{res?.tempPassword || '—'}</code>
          </div>
        ),
      });
    } catch (e) {
      message.error(e.message || "Couldn't create the merchant — check the required fields");
    } finally {
      setAdding(false);
    }
  };

  const handleAction = async (id, actionType) => {
    try {
      if (actionType === 'approveKyc') await approveKyc(id);
      if (actionType === 'suspend') await suspendMerchant(id);
      if (actionType === 'activate') await activateMerchant(id);
      if (actionType === 'resetPassword') {
        const res = await resetMerchantPassword(id);
        Modal.success({
          title: 'Temporary password issued',
          content: <div style={{ marginTop: 16 }}>
            <div style={{ color: 'var(--fk-text-muted)', fontSize: 13, marginBottom: 8 }}>Share this with the merchant securely. They must change it on first sign-in.</div>
            <code style={{ background: 'var(--fk-surface-2)', padding: '8px 12px', borderRadius: 6, fontSize: 14, wordBreak: 'break-all' }}>{res.tempPassword}</code>
          </div>,
          width: 500
        });
      }
      if (actionType === 'regenKey') {
        const res = await regenApiKey(id);
        Modal.success({
           title: 'API key regenerated',
           content: <div style={{marginTop: 16}}>
             <div style={{color: 'var(--fk-text-muted)', fontSize: 13, marginBottom: 8}}>Share this key with the merchant securely. It won't be shown again.</div>
             <code style={{background: 'var(--fk-surface-2)', padding: '8px 12px', borderRadius: 6, fontSize: 14, wordBreak: 'break-all'}}>{res.apiKey}</code>
           </div>,
           width: 500
        });
      }
      message.success('Done');
      if (isDrawerOpen && selectedMerchant?.id === id) {
         openDrawer(selectedMerchant); // Refresh drawer
      }
      load();
    } catch (e) {
      message.error(e.message || 'That action failed');
    }
  };

  const openEdit = (record) => {
    setEditTarget(record);
    editForm.setFieldsValue({
      businessName: record.businessName,
      contactEmail: record.contactEmail,
      contactPhone: record.contactPhone,
      website: record.website,
      countryCode: record.countryCode,
      currency: record.currency || 'USD',
      commissionRate: record.commissionRate ?? 90,
      payoutFeeRate: record.payoutFeeRate ?? 0,
      status: record.status || 'PENDING',
      sandboxMode: !!record.sandboxMode,
      kycVerified: !!record.kycVerified,
      allowedIps: record.allowedIps,
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (values) => {
    setEditing(true);
    try {
      await updateMerchant(editTarget.id, values);
      message.success('Merchant updated');
      setIsEditOpen(false);
      editForm.resetFields();
      if (isDrawerOpen && selectedMerchant?.id === editTarget.id) openDrawer(editTarget);
      load();
    } catch (e) {
      message.error(e.message || "Couldn't update the merchant");
    } finally {
      setEditing(false);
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
      message.error("Couldn't update the webhook URL");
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
      message.error("Couldn't load the details");
    } finally {
      setDetailLoading(false);
      setWebhookLogsLoading(false);
    }
  };

  /* ── Columns ── */
  const columns = [
    {
      title: 'Merchant',
      dataIndex: 'businessName',
      render: (t, r) => (
        <Space size={12}>
          <Avatar size={40} src={avatarDataUri(t)} style={{ borderRadius: 8 }} />
          <div>
            <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)', fontSize: 13 }}>{t || 'Unnamed'}</div>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{r.contactEmail}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Sector',
      dataIndex: 'website',
      render: (t) => <Tag style={{ borderRadius: 6, fontWeight: 600 }}>{t ? 'Online' : 'General'}</Tag>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s) => {
        const active = s === 'ACTIVE';
        return (
          <Tag color={active ? 'success' : 'error'} style={{ borderRadius: 6, fontWeight: 600 }}>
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
            { key: 'view', label: 'View', icon: <Store size={14} />, onClick: () => openDrawer(record) },
            { key: 'edit', label: 'Edit', icon: <Pencil size={14} />, onClick: () => openEdit(record) },
            { type: 'divider' },
            !record.kycVerified && { key: 'approveKyc', label: 'Approve KYC', icon: <ShieldCheck size={14} />, onClick: () => handleAction(record.id, 'approveKyc') },
            record.status !== 'ACTIVE' && { key: 'activate', label: 'Activate', icon: <CheckCircle size={14} />, onClick: () => handleAction(record.id, 'activate') },
            { key: 'regenKey', label: 'Regenerate API key', icon: <Key size={14} />, onClick: () => handleAction(record.id, 'regenKey') },
            { key: 'resetPassword', label: 'Reset password', icon: <KeyRound size={14} />, onClick: () => handleAction(record.id, 'resetPassword') },
            { type: 'divider' },
            (record.isActive || record.status === 'ACTIVE') && { key: 'suspend', label: 'Suspend', icon: <XCircle size={14} />, danger: true, onClick: () => handleAction(record.id, 'suspend') },
          ].filter(Boolean)
        }} trigger={['click']}>
          <Button type="text" icon={<MoreHorizontal size={18} color="var(--fk-text-muted)" />} />
        </Dropdown>
      )
    }
  ];

  /* ── Webhook logs columns ── */
  const webhookCols = [
    { title: 'Status', dataIndex: 'status', render: s => <Tag color={s === 'DELIVERED' ? 'success' : s === 'FAILED' ? 'error' : 'default'}>{s}</Tag> },
    { title: 'Attempt', dataIndex: 'attempts', align: 'center', render: v => <span style={{ fontSize: 12 }}>{v}/5</span> },
    { title: 'Time', dataIndex: 'createdAt', render: v => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{new Date(v).toLocaleString()}</span> },
  ];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Merchants</h1>
          <p style={{ color: 'var(--fk-text-muted)', margin: 0, fontSize: 13 }}>Manage business partners and corridors.</p>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={load} loading={loading}>Refresh</Button>
          <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsAddOpen(true)}>Add merchant</Button>
        </Space>
      </div>

      {/* ── Stats row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}><KpiCard title="Total merchants" value={totalMerchants} icon={Store} iconBg="var(--fk-surface-2)" iconColor="var(--fk-text-secondary)" /></Col>
        <Col xs={24} sm={8}><KpiCard title="Active" value={activeMerchants} icon={CheckCircle} iconBg="var(--fk-success-soft)" iconColor="var(--fk-success)" /></Col>
        <Col xs={24} sm={8}><KpiCard title="Suspended" value={suspendedMerchants} icon={AlertCircle} iconBg="var(--fk-danger-soft)" iconColor="var(--fk-danger)" /></Col>
      </Row>

      {/* ── Data table ── */}
      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between' }}>
           <Input
             placeholder="Search by business name or email"
             prefix={<Search size={14} color="var(--fk-text-muted)" />}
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

      {/* ── Add merchant modal ── */}
      <Modal
        title="Add merchant"
        open={isAddOpen}
        onCancel={() => { setIsAddOpen(false); addForm.resetFields(); }}
        onOk={() => addForm.submit()}
        confirmLoading={adding}
        okText="Create"
        forceRender
      >
        <Form layout="vertical" form={addForm} onFinish={handleAddSubmit} style={{ marginTop: 20 }}>
          <Form.Item name="businessName" label="Business name" rules={[{ required: true }]}>
             <Input placeholder="e.g. Acme Corp" />
          </Form.Item>
          <Form.Item name="contactEmail" label="Email" rules={[{ required: true, type: 'email' }]}>
             <Input placeholder="e.g. billing@acmecorp.com" prefix={<Mail size={14} color="var(--fk-text-muted)" />} />
          </Form.Item>
          <Form.Item name="contactPhone" label="Phone">
             <Input placeholder="e.g. +44 20 7946 0958" prefix={<Phone size={14} color="var(--fk-text-muted)" />} />
          </Form.Item>
          <Form.Item name="countryCode" label="Country code">
             <Input placeholder="e.g. GB, US" prefix={<Globe size={14} color="var(--fk-text-muted)" />} maxLength={2} style={{ textTransform: 'uppercase' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── Edit merchant modal ── */}
      <Modal
        title={`Edit merchant${editTarget ? ` — ${editTarget.businessName}` : ''}`}
        open={isEditOpen}
        onCancel={() => { setIsEditOpen(false); editForm.resetFields(); }}
        onOk={() => editForm.submit()}
        confirmLoading={editing}
        okText="Save changes"
        width={560}
        forceRender
      >
        <Form layout="vertical" form={editForm} onFinish={handleEditSubmit} style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="businessName" label="Business name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="contactEmail" label="Email (portal login)" rules={[{ required: true, type: 'email' }]}>
                <Input prefix={<Mail size={14} color="var(--fk-text-muted)" />} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="contactPhone" label="Phone">
                <Input prefix={<Phone size={14} color="var(--fk-text-muted)" />} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="website" label="Website">
                <Input prefix={<Link2 size={14} color="var(--fk-text-muted)" />} placeholder="https://" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="countryCode" label="Country">
                <Input maxLength={2} style={{ textTransform: 'uppercase' }} placeholder="BD" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="currency" label="Settlement currency">
                <Select options={['USD', 'EUR', 'GBP'].map(v => ({ value: v, label: v }))} />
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
              <Form.Item name="commissionRate" label="Merchant commission share (%)">
                <InputNumber min={0} max={100} step={0.5} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="payoutFeeRate" label="Payout fee rate (%)">
                <InputNumber min={0} max={100} step={0.1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="allowedIps" label="Allowed IPs (comma-separated, blank = any)">
            <Input.TextArea rows={2} placeholder="203.0.113.4, 198.51.100.0/24" />
          </Form.Item>
          <Space size={32}>
            <Form.Item name="kycVerified" label="KYC verified" valuePropName="checked" style={{ marginBottom: 0 }}>
              <Switch />
            </Form.Item>
            <Form.Item name="sandboxMode" label="Sandbox mode" valuePropName="checked" style={{ marginBottom: 0 }}>
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>

      {/* ── Activity & detail drawer ── */}
      <Drawer
        title={<span style={{ fontWeight: 600 }}>Merchant details</span>}
        placement="right"
        width={550}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
        extra={selectedMerchant && (
          <Button icon={<Pencil size={14} />} size="small" onClick={() => openEdit(selectedMerchant)}>Edit</Button>
        )}
      >
        {selectedMerchant && (
          <div>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 24, padding: 16, background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border-light)' }}>
              <Avatar size={56} src={avatarDataUri(selectedMerchant.businessName)} style={{ borderRadius: 12 }} />
              <div>
                <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{selectedMerchant.businessName}</div>
                <div style={{ fontSize: 13, color: 'var(--fk-text-muted)' }}>{selectedMerchant.contactEmail}</div>
                <Tag color={selectedMerchant.status === 'ACTIVE' ? 'success' : 'error'} style={{ marginTop: 8 }}>
                  {selectedMerchant.status || 'SUSPENDED'}
                </Tag>
              </div>
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, borderBottom: '1px solid var(--fk-border-light)', paddingBottom: 8 }}>Company details</h3>

            {detailLoading ? (
               <div style={{ color: 'var(--fk-text-muted)', fontSize: 13, padding: '20px 0' }}>Loading…</div>
            ) : merchantDetails ? (
               <>
                  <Descriptions column={1} size="small" bordered style={{ marginBottom: 24 }}>
                    <Descriptions.Item label="Phone">{merchantDetails.contactPhone || selectedMerchant.contactPhone || 'N/A'}</Descriptions.Item>
                    <Descriptions.Item label="Country">{merchantDetails.countryCode || selectedMerchant.countryCode || 'Global'}</Descriptions.Item>
                    <Descriptions.Item label="KYC status">
                      <Badge status={merchantDetails.kycVerified ? 'success' : 'warning'} text={merchantDetails.kycVerified ? 'VERIFIED' : 'PENDING'} />
                    </Descriptions.Item>
                    <Descriptions.Item label="Commission share">
                      <Tag color="blue">{merchantDetails.commissionRate || 90.00}%</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="Payout fee">
                      <Tag color="purple">{merchantDetails.payoutFeeRate || 0.00}%</Tag>
                    </Descriptions.Item>
                  </Descriptions>

                  {(merchantDetails.category || merchantDetails.kybStatus) && (
                    <>
                      <h3 style={{ fontSize: 14, fontWeight: 600, margin: '4px 0 12px', borderBottom: '1px solid var(--fk-border-light)', paddingBottom: 8 }}>Business / KYB</h3>
                      <Descriptions column={1} size="small" bordered style={{ marginBottom: 16 }}>
                        <Descriptions.Item label="Category">{merchantDetails.category || '—'}</Descriptions.Item>
                        <Descriptions.Item label="Owner">{merchantDetails.ownerName || '—'}</Descriptions.Item>
                        <Descriptions.Item label="Registration no.">{merchantDetails.registrationNo || '—'}</Descriptions.Item>
                        <Descriptions.Item label="Expected volume / mo">{merchantDetails.expectedMonthlyVolumeUsd ? `$${Number(merchantDetails.expectedMonthlyVolumeUsd).toLocaleString()}` : '—'}</Descriptions.Item>
                        <Descriptions.Item label="Use case">{merchantDetails.useCase || '—'}</Descriptions.Item>
                        <Descriptions.Item label="KYB status">
                          <Badge
                            status={merchantDetails.kybStatus === 'VERIFIED' ? 'success' : merchantDetails.kybStatus === 'REJECTED' ? 'error' : 'processing'}
                            text={merchantDetails.kybStatus || 'NOT_SUBMITTED'}
                          />
                        </Descriptions.Item>
                      </Descriptions>
                      {!merchantDetails.kycVerified && (
                        <Button type="primary" size="small" icon={<ShieldCheck size={13} />} onClick={() => handleAction(selectedMerchant.id, 'approveKyc')} style={{ marginBottom: 20 }}>
                          Approve KYB &amp; activate
                        </Button>
                      )}
                    </>
                  )}
               </>
            ) : (
               <div style={{ color: 'var(--fk-text-muted)', fontSize: 13, padding: '20px 0' }}>No details available.</div>
            )}

            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, borderBottom: '1px solid var(--fk-border-light)', paddingBottom: 8 }}>Developer</h3>
            <div style={{ padding: 16, background: 'var(--fk-surface-2)', borderRadius: 8, border: '1px dashed var(--fk-border)', marginBottom: 24 }}>
               <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 8, fontWeight: 600 }}>Webhook URL</div>
               <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                 <Input
                   prefix={<Link2 size={14} color="var(--fk-text-muted)" />}
                   placeholder="https://api.merchant.com/webhook"
                   value={webhookEdit}
                   onChange={e => setWebhookEdit(e.target.value)}
                 />
                 <Button type="primary" onClick={handleWebhookSave} loading={webhookSaving}>Save</Button>
               </div>

               <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 8, fontWeight: 600 }}>API key</div>
               <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                 <code style={{ fontSize: 13, background: 'var(--fk-surface)', padding: '4px 8px', borderRadius: 4, border: '1px solid var(--fk-border)', flex: 1 }}>
                   {merchantDetails?.apiKeyPrefix ? `${merchantDetails.apiKeyPrefix}••••••••` : 'Not generated yet'}
                 </code>
                 <Space>
                   {merchantDetails?.apiKey && (
                     <Button
                       size="small"
                       icon={<Eye size={14} />}
                       onClick={() => {
                         Modal.info({
                           title: 'Merchant API key',
                           content: (
                             <div style={{ marginTop: 20 }}>
                               <p><strong>Merchant:</strong> {selectedMerchant.businessName}</p>
                               <div style={{ background: 'var(--fk-surface-2)', padding: 16, borderRadius: 8, border: '1px solid var(--fk-border)' }}>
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

            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, borderBottom: '1px solid var(--fk-border-light)', paddingBottom: 8 }}>Webhook deliveries</h3>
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
