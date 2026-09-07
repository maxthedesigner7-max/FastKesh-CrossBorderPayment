import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Table, Tag, Drawer, Descriptions, Button, Input, Space, Segmented, App, Badge, Empty, Modal,
} from 'antd';
import { ShieldCheck, FileText, ExternalLink, Store, User } from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import {
  getKycApplications, getKycStats, getKycApplication, decideKyc, openKycDocument,
} from '../api';

dayjs.extend(relativeTime);   // .fromNow() used in the table + drawer

const STATUS = {
  DRAFT:     { color: 'default',    label: 'Draft' },
  SUBMITTED: { color: 'processing', label: 'Submitted' },
  IN_REVIEW: { color: 'blue',       label: 'In review' },
  MORE_INFO: { color: 'warning',    label: 'Changes requested' },
  APPROVED:  { color: 'success',    label: 'Approved' },
  REJECTED:  { color: 'error',      label: 'Rejected' },
};
const FILTERS = ['SUBMITTED', 'IN_REVIEW', 'MORE_INFO', 'APPROVED', 'REJECTED', 'ALL'];
const ACTIONABLE = new Set(['SUBMITTED', 'IN_REVIEW', 'MORE_INFO']);
const DOC_LABEL = {
  NATIONAL_ID: 'National ID', BUSINESS_REGISTRATION: 'Business registration',
  PROOF_OF_ADDRESS: 'Proof of address', BANK_PROOF: 'Bank proof', OTHER: 'Other',
};

export default function KycReview() {
  const { message, modal } = App.useApp();
  const [filter, setFilter] = useState('SUBMITTED');
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);   // { application, documents }
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const fetchRows = useCallback(async () => {
    const [list, s] = await Promise.all([
      getKycApplications(filter === 'ALL' ? undefined : filter),
      getKycStats().catch(() => ({})),
    ]);
    setRows(Array.isArray(list) ? list : []);
    setStats(s || {});
  }, [filter]);

  useEffect(() => {
    let alive = true;
    // fetchRows only sets state after an await — no synchronous cascade here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchRows()
      .catch((e) => { if (alive) message.error(e.message || 'Could not load applications'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [fetchRows, message]);

  const changeFilter = (v) => { setLoading(true); setFilter(v); };

  const openDrawer = async (id) => {
    setOpen(true);
    setDetail(null);
    setNotes('');
    setReason('');
    try {
      const d = await getKycApplication(id);
      setDetail(d);
      setNotes(d.application.reviewNotes || '');
    } catch (e) {
      message.error(e.message || 'Could not load the application');
    }
  };

  const decide = async (decision) => {
    if ((decision === 'REJECTED' || decision === 'MORE_INFO') && !reason.trim()) {
      message.warning(decision === 'REJECTED' ? 'Add a reason for the applicant.' : 'Say what needs to change.');
      return;
    }
    const run = async () => {
      setBusy(true);
      try {
        await decideKyc(detail.application.id, {
          decision,
          reviewNotes: notes.trim() || undefined,
          rejectionReason: reason.trim() || undefined,
        });
        message.success(
          decision === 'APPROVED' ? 'Approved and activated'
            : decision === 'REJECTED' ? 'Application rejected'
            : 'Sent back to the applicant',
        );
        setOpen(false);
        setLoading(true);
        fetchRows().catch(() => {}).finally(() => setLoading(false));
      } catch (e) {
        message.error(e.message || 'Could not record the decision');
      } finally {
        setBusy(false);
      }
    };
    if (decision === 'APPROVED') {
      modal.confirm({
        title: 'Approve this application?',
        content: `${label(detail.application)} will be verified and their account activated.`,
        okText: 'Approve', onOk: run,
      });
    } else {
      run();
    }
  };

  const columns = useMemo(() => [
    {
      title: 'Applicant', dataIndex: 'legalName',
      render: (_, r) => (
        <Space>
          {r.subjectType === 'MERCHANT' ? <Store size={15} /> : <User size={15} />}
          <div>
            <div style={{ fontWeight: 600, color: 'var(--fk-text-primary)' }}>
              {r.businessName || r.legalName || '—'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--fk-text-muted)' }}>{r.contactEmail}</div>
          </div>
        </Space>
      ),
    },
    { title: 'Type', dataIndex: 'subjectType', width: 110,
      render: (v) => <Tag>{v === 'MERCHANT' ? 'Merchant' : 'Agent'}</Tag> },
    { title: 'Status', dataIndex: 'status', width: 160,
      render: (v) => <Tag color={(STATUS[v] || {}).color}>{(STATUS[v] || {}).label || v}</Tag> },
    { title: 'Submitted', dataIndex: 'submittedAt', width: 150,
      render: (v) => v ? dayjs(v).format('DD MMM, HH:mm') : <span style={{ color: 'var(--fk-text-muted)' }}>—</span> },
    { title: 'Updated', dataIndex: 'updatedAt', width: 150,
      render: (v) => v ? dayjs(v).fromNow() : '—' },
  ], []);

  const a = detail?.application;

  return (
    <div>
      <div className="fk-page-header">
        <div>
          <div className="fk-page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={19} /> KYC review
          </div>
          <div className="fk-page-subtitle">Verify agent and merchant applications. Approving activates the account.</div>
        </div>
      </div>

      <Segmented
        value={filter}
        onChange={changeFilter}
        options={FILTERS.map((f) => ({
          value: f,
          label: f === 'ALL' ? 'All' : (
            <Space size={6}>
              {(STATUS[f] || {}).label || f}
              {stats[f] ? <Badge count={stats[f]} color="var(--fk-primary)" size="small" /> : null}
            </Space>
          ),
        }))}
        style={{ marginBottom: 16 }}
      />

      <div className="fk-card">
        <Table
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={rows}
          onRow={(r) => ({ onClick: () => openDrawer(r.id), style: { cursor: 'pointer' } })}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          locale={{ emptyText: <Empty description="Nothing here" /> }}
        />
      </div>

      <Drawer
        width={560}
        open={open}
        onClose={() => setOpen(false)}
        title={a ? label(a) : 'Application'}
        extra={a ? <Tag color={(STATUS[a.status] || {}).color}>{(STATUS[a.status] || {}).label}</Tag> : null}
      >
        {!a ? <div style={{ padding: 40, textAlign: 'center' }}>Loading…</div> : (
          <Space direction="vertical" size={18} style={{ display: 'flex' }}>
            <Descriptions column={1} size="small" bordered
              items={[
                { label: 'Type', children: a.subjectType === 'MERCHANT' ? 'Merchant (KYB)' : 'Agent (KYC)' },
                { label: 'Legal name', children: a.legalName || '—' },
                a.subjectType === 'MERCHANT' && { label: 'Business name', children: a.businessName || '—' },
                a.subjectType === 'MERCHANT' && { label: 'Registration no.', children: a.registrationNo || '—' },
                a.subjectType === 'MERCHANT' && { label: 'Category', children: a.businessCategory || '—' },
                a.subjectType === 'MERCHANT' && { label: 'Owner', children: a.ownerName || '—' },
                a.subjectType === 'MERCHANT' && { label: 'Website', children: a.website || '—' },
                a.subjectType === 'MERCHANT' && { label: 'Expected volume', children: a.expectedMonthlyVolumeUsd ? `$${Number(a.expectedMonthlyVolumeUsd).toLocaleString()}/mo` : '—' },
                a.subjectType === 'AGENT' && { label: 'Date of birth', children: a.dateOfBirth || '—' },
                a.subjectType === 'AGENT' && { label: 'National ID', children: a.nationalIdNumber || '—' },
                { label: 'Email', children: a.contactEmail || '—' },
                { label: 'Phone', children: a.contactPhone || '—' },
                { label: 'Address', children: [a.addressLine, a.city, a.postalCode, a.countryCode].filter(Boolean).join(', ') || '—' },
                { label: 'Bank', children: [a.bankName, a.bankAccountName, a.bankAccountNumber].filter(Boolean).join(' · ') || '—' },
                a.useCase && { label: 'Use case', children: a.useCase },
              ].filter(Boolean)}
            />

            <div>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>Documents ({detail.documents.length})</div>
              {detail.documents.length === 0
                ? <div style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>None uploaded.</div>
                : (
                  <Space direction="vertical" size={6} style={{ display: 'flex' }}>
                    {detail.documents.map((d) => (
                      <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <FileText size={14} />
                        <Tag>{DOC_LABEL[d.docType] || d.docType}</Tag>
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {d.fileName}
                        </span>
                        <Button size="small" icon={<ExternalLink size={13} />}
                          onClick={() => openKycDocument(a.id, d.id).catch((e) => message.error(e.message))}>
                          View
                        </Button>
                      </div>
                    ))}
                  </Space>
                )}
            </div>

            {a.rejectionReason && (
              <div style={{ fontSize: 13, color: 'var(--fk-text-secondary)' }}>
                <b>Last note to applicant:</b> {a.rejectionReason}
              </div>
            )}

            {ACTIONABLE.has(a.status) ? (
              <div style={{ borderTop: '1px solid var(--fk-border-light)', paddingTop: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>
                  Internal review notes
                </div>
                <Input.TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
                  placeholder="Only visible to admins" />
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)', margin: '12px 0 6px' }}>
                  Message to applicant (required to reject or request changes)
                </div>
                <Input.TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
                  placeholder="What's missing / why it's declined" />
                <Space style={{ marginTop: 14 }}>
                  <Button type="primary" loading={busy} onClick={() => decide('APPROVED')}>Approve &amp; activate</Button>
                  <Button loading={busy} onClick={() => decide('MORE_INFO')}>Request changes</Button>
                  <Button danger loading={busy} onClick={() => decide('REJECTED')}>Reject</Button>
                </Space>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--fk-text-muted)' }}>
                {a.reviewedBy ? `Last decided by ${a.reviewedBy} ${a.reviewedAt ? dayjs(a.reviewedAt).fromNow() : ''}.` : 'No decision yet.'}
              </div>
            )}
          </Space>
        )}
      </Drawer>
    </div>
  );
}

function label(a) {
  return a.businessName || a.legalName || a.contactEmail || 'Application';
}
