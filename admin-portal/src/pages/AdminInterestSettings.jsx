import React, { useState, useEffect, useCallback } from 'react';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import useDebouncedValue from '@fastkesh/shared/useDebouncedValue.js';
import {
  Table, Card, Typography, Space, Button, InputNumber, Badge, Tag, Tabs, Row, Col,
  Statistic, Modal, Form, Input, Select, Popconfirm, Empty, App,
} from 'antd';
import {
  Percent, Save, RefreshCw, UserCheck, Store, Info, ShieldCheck, Check, X, Trash2, Plus,
} from 'lucide-react';
import {
  getMerchantRates, updateMerchantRates,
  getAgentRates, updateAgentRates,
  getInterestApprovals, approveInterestChange, rejectInterestChange,
  getMerchantCorridorRates, proposeCorridorRate, deleteCorridorRate,
} from '../api';

const { Title, Text } = Typography;

const ACTION_LABEL = {
  UPDATE_MERCHANT_RATE: 'Merchant rate',
  UPDATE_AGENT_RATE: 'Agent rate',
  UPDATE_CORRIDOR_RATE: 'Corridor rate',
};

export default function AdminInterestSettings() {
  const { message } = App.useApp();
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [edits, setEdits] = useState({});
  const [merchantSearch, setMerchantSearch] = useState('');
  const [agentSearch, setAgentSearch] = useState('');
  const merchantQ = useDebouncedValue(merchantSearch.trim());
  const agentQ = useDebouncedValue(agentSearch.trim());

  // Both rate lists are server-paged and searched.
  const merchantTable = useServerTable(getMerchantRates, { pageSize: 20, filters: { q: merchantQ } });
  const agentTable = useServerTable(getAgentRates, { pageSize: 20, filters: { q: agentQ } });
  const merchants = merchantTable.rows;
  const agents = agentTable.rows;
  const [updating, setUpdating] = useState(null);
  const [acting, setActing] = useState(null);
  const [rejectFor, setRejectFor] = useState(null);
  const [rejectForm] = Form.useForm();

  // corridor overrides, keyed by merchant id
  const [corridors, setCorridors] = useState({});
  const [corridorBusy, setCorridorBusy] = useState({});
  const [corridorForm] = Form.useForm();
  const [addCorridorFor, setAddCorridorFor] = useState(null);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    try {
      const apRes = await getInterestApprovals();
      setApprovals(Array.isArray(apRes) ? apRes : []);
    } catch {
      message.error('Failed to load pending approvals');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => { loadApprovals(); }, [loadApprovals]);

  // Reload everything after a change is proposed or decided.
  const fetchData = useCallback(() => {
    loadApprovals();
    merchantTable.reload();
    agentTable.reload();
  }, [loadApprovals, merchantTable, agentTable]);

  const proposeMerchant = async (record) => {
    setUpdating(record.id);
    try {
      await updateMerchantRates(record.id, {
        commissionRate: editedValue(record, 'commissionRate'),
        payoutFeeRate: editedValue(record, 'payoutFeeRate'),
      });
      message.success(`Change to ${record.businessName} proposed — pending approval`);
      clearEdit(record.id);
      fetchData();
    } catch { message.error('Could not propose the change'); }
    finally { setUpdating(null); }
  };

  const proposeAgent = async (record) => {
    setUpdating(record.id);
    try {
      await updateAgentRates(record.id, { commissionRate: editedValue(record, 'commissionRate') });
      message.success(`Change to ${record.fullName} proposed — pending approval`);
      clearEdit(record.id);
      fetchData();
    } catch { message.error('Could not propose the change'); }
    finally { setUpdating(null); }
  };

  const approve = async (id) => {
    setActing(id);
    try { await approveInterestChange(id); message.success('Approved and applied'); fetchData(); }
    catch (e) { message.error(e?.message || 'Approve failed'); }
    finally { setActing(null); }
  };

  const doReject = async (v) => {
    setActing(rejectFor);
    try {
      await rejectInterestChange(rejectFor, v.reason);
      message.success('Rejected');
      setRejectFor(null); rejectForm.resetFields(); fetchData();
    } catch (e) { message.error(e?.message || 'Reject failed'); }
    finally { setActing(null); }
  };

  // ── corridor overrides ─────────────────────────────────────────────────
  const loadCorridors = useCallback(async (merchantId) => {
    setCorridorBusy((b) => ({ ...b, [merchantId]: true }));
    try {
      const rows = await getMerchantCorridorRates(merchantId);
      setCorridors((c) => ({ ...c, [merchantId]: Array.isArray(rows) ? rows : [] }));
    } catch {
      setCorridors((c) => ({ ...c, [merchantId]: [] }));
    } finally {
      setCorridorBusy((b) => ({ ...b, [merchantId]: false }));
    }
  }, []);

  const addCorridor = async (merchantId, v) => {
    try {
      await proposeCorridorRate(merchantId, {
        targetCurrency: v.targetCurrency,
        commissionRate: v.commissionRate,
        payoutFeeRate: v.payoutFeeRate ?? 0,
      });
      message.success('Corridor override proposed — pending approval');
      setAddCorridorFor(null); corridorForm.resetFields();
      fetchData();
    } catch (e) { message.error(e?.message || 'Could not propose the corridor rate'); }
  };

  const removeCorridor = async (merchantId, rateId) => {
    try { await deleteCorridorRate(rateId); message.success('Corridor override removed'); loadCorridors(merchantId); }
    catch { message.error('Could not remove the override'); }
  };

  // Unsaved rate edits live here, keyed by row id, so the fetched page stays untouched.
  const editedValue = (record, field) => edits[record.id]?.[field] ?? record[field];
  const rateInput = (max, record, field) => (
    <InputNumber min={0} max={max} step={0.01} precision={2} value={editedValue(record, field)}
                 formatter={(v) => `${v}%`} parser={(v) => v.replace('%', '')} style={{ width: 120 }}
                 onChange={(val) => setEdits((e) => ({ ...e, [record.id]: { ...e[record.id], [field]: val } }))} />
  );

  const clearEdit = (id) => setEdits((e) => { const { [id]: _dropped, ...rest } = e; return rest; });

  const merchantColumns = [
    { title: 'Merchant', dataIndex: 'businessName', render: (t) => <Space><Store size={14} color="var(--fk-text-muted)" /><Text strong>{t}</Text></Space> },
    { title: 'Transaction commission', dataIndex: 'commissionRate', render: (_, r) => rateInput(100, r, 'commissionRate') },
    { title: 'Payout fee', dataIndex: 'payoutFeeRate', render: (_, r) => rateInput(10, r, 'payoutFeeRate') },
    { title: '', key: 'action', align: 'right', render: (_, r) => (
      <Button type="primary" icon={<Save size={14} />} loading={updating === r.id} onClick={() => proposeMerchant(r)}>Propose</Button>
    ) },
  ];

  const agentColumns = [
    { title: 'Agent', dataIndex: 'fullName', render: (t) => <Space><UserCheck size={14} color="var(--fk-text-muted)" /><Text strong>{t}</Text></Space> },
    { title: 'Transaction commission', dataIndex: 'commissionRate', render: (_, r) => rateInput(100, r, 'commissionRate') },
    { title: '', key: 'action', align: 'right', render: (_, r) => (
      <Button type="primary" icon={<Save size={14} />} loading={updating === r.id} onClick={() => proposeAgent(r)}>Propose</Button>
    ) },
  ];

  const approvalColumns = [
    { title: 'Change', dataIndex: 'actionType', render: (t, r) => (
      <div>
        <Tag color="blue">{ACTION_LABEL[t] || t}</Tag>
        <Text strong style={{ marginLeft: 6 }}>{r.targetName || String(r.entityId).slice(0, 8)}</Text>
      </div>
    ) },
    { title: 'Proposed', dataIndex: 'newData', render: (d) => (
      <Space size={4} wrap>
        {Object.entries(d || {}).map(([k, v]) => <Tag key={k}>{k}: {String(v)}{typeof v === 'number' || /rate/i.test(k) ? '' : ''}</Tag>)}
      </Space>
    ) },
    { title: 'Requested by', dataIndex: 'requestedBy', render: (v) => <Text style={{ fontSize: 12 }}>{v}</Text> },
    { title: 'When', dataIndex: 'createdAt', render: (v) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleString() : '—'}</Text> },
    { title: '', key: 'act', align: 'right', render: (_, r) => (
      <Space>
        <Popconfirm title="Approve and apply this change?" okText="Approve" onConfirm={() => approve(r.id)}>
          <Button size="small" type="primary" icon={<Check size={13} />} loading={acting === r.id}>Approve</Button>
        </Popconfirm>
        <Button size="small" danger icon={<X size={13} />} onClick={() => setRejectFor(r.id)}>Reject</Button>
      </Space>
    ) },
  ];

  const corridorPanel = (merchant) => {
    const rows = corridors[merchant.id] || [];
    return (
      <div style={{ padding: '4px 8px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text strong style={{ fontSize: 12 }}>Corridor overrides for {merchant.businessName}</Text>
          <Button size="small" icon={<Plus size={12} />} onClick={() => { setAddCorridorFor(merchant.id); corridorForm.resetFields(); }}>Add override</Button>
        </div>
        <Table
          size="small" rowKey="id" pagination={false} loading={!!corridorBusy[merchant.id]}
          dataSource={rows}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No corridor overrides — this merchant uses the flat rate above." /> }}
          columns={[
            { title: 'Corridor', dataIndex: 'targetCurrency', render: (v) => <Tag>{v}</Tag> },
            { title: 'Commission', dataIndex: 'commissionRate', render: (v) => `${v}%` },
            { title: 'Payout fee', dataIndex: 'payoutFeeRate', render: (v) => `${v ?? 0}%` },
            { title: '', key: 'del', align: 'right', render: (_, cr) => (
              <Popconfirm title="Remove this override?" okText="Remove" okButtonProps={{ danger: true }} onConfirm={() => removeCorridor(merchant.id, cr.id)}>
                <Button size="small" type="text" danger icon={<Trash2 size={12} />} />
              </Popconfirm>
            ) },
          ]}
        />
      </div>
    );
  };

  return (
    <div className="fk-page">
      <div className="fk-page-header">
        <Row justify="space-between" align="middle">
          <Col>
            <Title level={4} style={{ margin: 0 }}>
              <Space><Percent size={20} color="var(--fk-success)" />Interest &amp; Commission Control</Space>
            </Title>
            <Text type="secondary">Configure how spread and fees are split across the network. Every change is proposed, then approved here.</Text>
          </Col>
          <Col>
            <Button icon={<RefreshCw size={14} />} onClick={fetchData} loading={loading}>Refresh</Button>
          </Col>
        </Row>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}><Card variant="borderless" className="fk-stat-card">
          <Statistic title="Default merchant split" value="90.0" suffix="%" prefix={<Store size={16} />} valueStyle={{ color: 'var(--fk-success)' }} />
          <Text type="secondary" style={{ fontSize: 11 }}>Spread earned by merchants unless overridden.</Text>
        </Card></Col>
        <Col span={8}><Card variant="borderless" className="fk-stat-card">
          <Statistic title="Default agent split" value="3.0" suffix="%" prefix={<UserCheck size={16} />} valueStyle={{ color: 'var(--fk-warning)' }} />
          <Text type="secondary" style={{ fontSize: 11 }}>Spread earned by agents unless overridden.</Text>
        </Card></Col>
        <Col span={8}><Card variant="borderless" className="fk-stat-card">
          <Statistic title="Platform share" value="7.0" suffix="%" prefix={<ShieldCheck size={16} />} valueStyle={{ color: 'var(--fk-info)' }} />
          <Text type="secondary" style={{ fontSize: 11 }}>Remaining spread retained as platform revenue.</Text>
        </Card></Col>
      </Row>

      <Card variant="borderless" styles={{ body: { padding: 0 } }}>
        <Tabs
          defaultActiveKey={approvals.length ? 'approvals' : 'merchants'}
          style={{ padding: '0 24px' }}
          items={[
            {
              key: 'merchants',
              label: <Space><Store size={14} />Merchants</Space>,
              children: (
                <Table
                  columns={merchantColumns} dataSource={merchants} loading={merchantTable.loading}
                  pagination={merchantTable.pagination} rowKey="id"
                  title={() => (
                    <Input allowClear value={merchantSearch} onChange={(e) => setMerchantSearch(e.target.value)}
                           placeholder="Search merchants" style={{ maxWidth: 280 }} />
                  )}
                  style={{ paddingBottom: 24 }}
                  expandable={{
                    expandedRowRender: corridorPanel,
                    onExpand: (expanded, r) => { if (expanded && !corridors[r.id]) loadCorridors(r.id); },
                  }}
                />
              ),
            },
            {
              key: 'agents',
              label: <Space><UserCheck size={14} />Agents</Space>,
              children: (
                <Table
                  columns={agentColumns} dataSource={agents} loading={agentTable.loading}
                  pagination={agentTable.pagination} rowKey="id"
                  title={() => (
                    <Input allowClear value={agentSearch} onChange={(e) => setAgentSearch(e.target.value)}
                           placeholder="Search agents" style={{ maxWidth: 280 }} />
                  )}
                  style={{ paddingBottom: 24 }}
                />
              ),
            },
            {
              key: 'approvals',
              label: <Space><Check size={14} />Pending Approvals <Badge count={approvals.length} /></Space>,
              children: (
                <Table
                  columns={approvalColumns} dataSource={approvals} loading={loading} pagination={false} rowKey="id"
                  style={{ paddingBottom: 24 }}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No changes waiting for approval." /> }}
                />
              ),
            },
          ]}
        />
      </Card>

      <div style={{ marginTop: 16 }}>
        <Card variant="borderless" size="small" style={{ background: 'var(--fk-surface-2)' }}>
          <Space align="start">
            <Info size={14} style={{ marginTop: 3, color: 'var(--fk-text-muted)' }} />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Rate and fee changes are <strong>maker-checker</strong>: proposing a change (or a corridor override)
              creates a request in <strong>Pending Approvals</strong>. It only takes effect once a second
              super-admin approves it. Approved changes apply to new transactions and payouts; historical records
              are never altered. Removing a corridor override is immediate.
            </Text>
          </Space>
        </Card>
      </div>

      <Modal
        title="Reject change"
        open={!!rejectFor}
        onCancel={() => setRejectFor(null)}
        onOk={() => rejectForm.submit()}
        okText="Reject"
        okButtonProps={{ danger: true, loading: acting === rejectFor }}
      >
        <Form form={rejectForm} layout="vertical" onFinish={doReject} style={{ marginTop: 12 }}>
          <Form.Item name="reason" label="Reason" rules={[{ required: true, message: 'Give a reason' }]}>
            <Input.TextArea rows={3} placeholder="e.g. commission too low for this corridor's risk" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Add corridor override"
        open={!!addCorridorFor}
        onCancel={() => setAddCorridorFor(null)}
        onOk={() => corridorForm.submit()}
        okText="Propose"
      >
        <Form form={corridorForm} layout="vertical" onFinish={(v) => addCorridor(addCorridorFor, v)}
              initialValues={{ targetCurrency: 'BDT', payoutFeeRate: 0 }} style={{ marginTop: 12 }}>
          <Form.Item name="targetCurrency" label="Corridor" rules={[{ required: true }]}>
            <Select options={[{ value: 'BDT', label: 'BDT — Bangladesh' }]} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="commissionRate" label="Commission (%)"
                         rules={[{ required: true, message: 'Required' }, { type: 'number', min: 0, max: 100 }]}>
                <InputNumber min={0} max={100} step={0.01} precision={2} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="payoutFeeRate" label="Payout fee (%)"
                         rules={[{ type: 'number', min: 0, max: 10 }]}>
                <InputNumber min={0} max={10} step={0.01} precision={2} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Text type="secondary" style={{ fontSize: 12 }}>This proposal goes to Pending Approvals.</Text>
        </Form>
      </Modal>
    </div>
  );
}
