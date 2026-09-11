import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Row, Col, Table, Tag, Button, Upload, Modal, Form, Select, Input, Popconfirm, Empty, App,
} from 'antd';
import { RefreshCw, Upload as UploadIcon, UserPlus, Trash2, AlertTriangle } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import StatTile from '@fastkesh/shared/StatTile.jsx';
import { getReconciliationPending, uploadBankStatement, assignReconciliationDeposit, dismissReconciliationDeposit, getAgentOptions } from '../api';

const fmtAmt = (v, c) => `${c === 'BDT' ? '৳' : c === 'USD' ? '$' : ''}${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}${c && c !== 'BDT' && c !== 'USD' ? ' ' + c : ''}`;

export default function Reconciliation() {
  const { message } = App.useApp();
  const [rows, setRows] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [assignFor, setAssignFor] = useState(null); // deposit row
  const [assignForm] = Form.useForm();
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      getReconciliationPending().then((r) => setRows(Array.isArray(r) ? r : [])).catch(() => setRows([])),
      // Active agents only, as {id, fullName, uniqueReference} — the old call returned
      // {agent, currentBalance} rows, so every option's value was undefined.
      getAgentOptions().then((a) => setAgents(Array.isArray(a) ? a : [])).catch(() => setAgents([])),
    ]).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const agentOptions = useMemo(
    () => agents.map((a) => ({ value: a.id, label: `${a.fullName || a.name || a.id}${a.uniqueReference ? ` · ${a.uniqueReference}` : ''}` })),
    [agents],
  );

  const doUpload = (file) => {
    const fd = new FormData();
    fd.append('file', file);
    setUploading(true);
    uploadBankStatement(fd)
      .then((res) => {
        message.success(`Statement processed — ${res.matchedCount ?? 0} matched, ${res.unmatchedCount ?? 0} to review`);
        load();
      })
      .catch((e) => message.error(e?.message || 'Upload failed'))
      .finally(() => setUploading(false));
    return false; // stop antd auto-upload
  };

  const doAssign = async (v) => {
    setBusy(true);
    try {
      await assignReconciliationDeposit(assignFor.id, v.agentId);
      message.success('Deposit reconciled — agent float credited');
      setAssignFor(null); assignForm.resetFields(); load();
    } catch (e) { message.error(e?.message || 'Assign failed'); }
    finally { setBusy(false); }
  };

  const doDismiss = async (id) => {
    try { await dismissReconciliationDeposit(id, 'not an agent float top-up'); message.success('Line dismissed'); load(); }
    catch (e) { message.error(e?.message || 'Dismiss failed'); }
  };

  const cols = [
    { title: 'Bank reference', dataIndex: 'agentReference', render: (v) => <span style={{ fontFamily: 'var(--fk-font-mono, monospace)', fontSize: 12 }}>{v || '—'}</span> },
    { title: 'Amount', dataIndex: 'amount', align: 'right', render: (v, r) => <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmtAmt(v, r.currency)}</span> },
    { title: 'Bank txn id', dataIndex: 'bankTxnId', render: (v) => <span style={{ fontFamily: 'var(--fk-font-mono, monospace)', fontSize: 11 }}>{v}</span> },
    { title: 'Why unmatched', dataIndex: 'rejectionReason', render: (v) => <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{v || 'no reference match'}</span> },
    { title: 'Seen', dataIndex: 'createdAt', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleString() : '—'}</span> },
    { title: '', key: 'act', align: 'right', render: (_, r) => (
      <span style={{ display: 'inline-flex', gap: 8 }}>
        <Button size="small" type="primary" icon={<UserPlus size={13} />} onClick={() => { setAssignFor(r); assignForm.resetFields(); }}>Assign</Button>
        <Popconfirm title="Dismiss this bank line?" description="Use for bank fees / wrong-account transfers." okText="Dismiss" okButtonProps={{ danger: true }} onConfirm={() => doDismiss(r.id)}>
          <Button size="small" type="text" danger icon={<Trash2 size={13} />} />
        </Popconfirm>
      </span>
    ) },
  ];

  return (
    <div className="fade-in">
      <PageHeader
        title="Reconciliation"
        subtitle="Bank statement lines that could not be auto-matched to an agent's float reference."
        actions={
          <>
            <Button icon={<RefreshCw size={14} />} onClick={load}>Refresh</Button>
            <Upload showUploadList={false} beforeUpload={doUpload} accept=".csv">
              <Button type="primary" icon={<UploadIcon size={14} />} loading={uploading}>Upload bank statement</Button>
            </Upload>
          </>
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} sm={12} md={8}><StatTile label="Awaiting review" value={rows.length} icon={AlertTriangle} accent={rows.length ? 'var(--fk-warning)' : 'var(--fk-success)'} /></Col>
      </Row>

      <div className="fk-card">
        <div className="fk-card-header">
          <div className="fk-card-title">{rows.length} unmatched line{rows.length !== 1 ? 's' : ''}</div>
        </div>
        <Table
          dataSource={rows} columns={cols} rowKey="id" size="small" loading={loading} pagination={{ pageSize: 20 }}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing to reconcile — every bank line matched an agent." /> }}
        />
      </div>

      <Modal
        title={assignFor ? `Assign ${fmtAmt(assignFor.amount, assignFor.currency)} to an agent` : 'Assign deposit'}
        open={!!assignFor}
        onCancel={() => setAssignFor(null)}
        onOk={() => assignForm.submit()}
        okText="Credit agent float"
        confirmLoading={busy}
      >
        {assignFor && (
          <Form form={assignForm} layout="vertical" onFinish={doAssign} style={{ marginTop: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 12 }}>
              Bank ref <strong>{assignFor.agentReference || '—'}</strong> · txn <span style={{ fontFamily: 'var(--fk-font-mono, monospace)' }}>{assignFor.bankTxnId}</span>.
              The agent's {assignFor.currency} float is credited by {fmtAmt(assignFor.amount, assignFor.currency)}.
            </div>
            <Form.Item name="agentId" label="Agent" rules={[{ required: true, message: 'Pick an agent' }]}>
              <Select
                showSearch options={agentOptions} placeholder="Search agent by name or reference"
                filterOption={(input, opt) => (opt?.label || '').toLowerCase().includes(input.toLowerCase())}
              />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
}
