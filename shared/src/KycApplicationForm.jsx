/**
 * KycApplicationForm — the shared agent / merchant verification application.
 *
 * Props:
 *   subjectType : 'AGENT' | 'MERCHANT'
 *   api         : { get, save, submit, uploadDoc, deleteDoc }
 *                 get()            -> { application, documents }
 *                 save(fields)     -> application
 *                 submit()         -> application
 *                 uploadDoc(type, file) -> document
 *                 deleteDoc(id)    -> void
 *
 * One application per subject. DRAFT / MORE_INFO / REJECTED are editable and can
 * be (re)submitted; SUBMITTED / IN_REVIEW are read-only; APPROVED shows a
 * verified summary.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  Form, Input, InputNumber, DatePicker, Button, Upload, App, Alert, Tag,
  Spin, Space, Divider, Row, Col,
} from 'antd';
import {
  UploadCloud, FileText, Trash2, CheckCircle2, Clock, ShieldCheck, Send,
} from 'lucide-react';
import dayjs from 'dayjs';

const EDITABLE = new Set(['DRAFT', 'MORE_INFO', 'REJECTED']);

const DOC_TYPES = {
  MERCHANT: [
    { key: 'BUSINESS_REGISTRATION', label: 'Business registration / trade licence', required: true },
    { key: 'NATIONAL_ID', label: "Owner's national ID", required: true },
    { key: 'PROOF_OF_ADDRESS', label: 'Proof of business address', required: true },
    { key: 'BANK_PROOF', label: 'Bank statement or cancelled cheque', required: false },
  ],
  AGENT: [
    { key: 'NATIONAL_ID', label: 'National ID — front & back, or one PDF', required: true },
    { key: 'PROOF_OF_ADDRESS', label: 'Proof of address (utility bill, bank letter)', required: true },
    { key: 'BANK_PROOF', label: 'Bank statement', required: false },
  ],
};

const STATUS_TAG = {
  DRAFT: { color: 'default', label: 'Draft' },
  SUBMITTED: { color: 'processing', label: 'Submitted' },
  IN_REVIEW: { color: 'processing', label: 'In review' },
  MORE_INFO: { color: 'warning', label: 'Changes requested' },
  APPROVED: { color: 'success', label: 'Verified' },
  REJECTED: { color: 'error', label: 'Declined' },
};

const kb = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function KycApplicationForm({ subjectType, api }) {
  const isAgent = subjectType === 'AGENT';
  const { message } = App.useApp();
  const [form] = Form.useForm();

  const [loading, setLoading] = useState(true);
  const [app, setApp] = useState(null);
  const [docs, setDocs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const editable = !!app && EDITABLE.has(app.status);
  const docTypes = DOC_TYPES[subjectType] || DOC_TYPES.MERCHANT;
  const docsByType = useMemo(() => {
    const m = {};
    for (const d of docs) (m[d.docType] = m[d.docType] || []).push(d);
    return m;
  }, [docs]);

  const load = async () => {
    try {
      const { application, documents } = await api.get();
      setApp(application);
      setDocs(documents || []);
      form.setFieldsValue({
        ...application,
        dateOfBirth: application.dateOfBirth ? dayjs(application.dateOfBirth) : null,
      });
    } catch (e) {
      message.error(e.message || 'Could not load your application');
    } finally {
      setLoading(false);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const collect = () => {
    const v = form.getFieldsValue();
    return { ...v, dateOfBirth: v.dateOfBirth ? dayjs(v.dateOfBirth).format('YYYY-MM-DD') : null };
  };

  const save = async () => {
    setSaving(true);
    try {
      const a = await api.save(collect());
      setApp(a);
      message.success('Saved');
    } catch (e) {
      message.error(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      await api.save(collect());
      const a = await api.submit();
      setApp(a);
      message.success('Application submitted for review');
    } catch (e) {
      message.error(e.message || 'Could not submit — check the fields and documents');
    } finally {
      setSubmitting(false);
    }
  };

  const doUpload = (docType) => async (file) => {
    if (file.size > 8 * 1024 * 1024) { message.error('File is larger than 8 MB'); return Upload.LIST_IGNORE; }
    try {
      await api.uploadDoc(docType, file);
      await load();
      message.success('Uploaded');
    } catch (e) {
      message.error(e.message || 'Upload failed');
    }
    return Upload.LIST_IGNORE;
  };

  const removeDoc = async (id) => {
    try {
      await api.deleteDoc(id);
      setDocs((d) => d.filter((x) => x.id !== id));
    } catch (e) {
      message.error(e.message || 'Could not remove document');
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '80px 0' }}><Spin size="large" /></div>;
  }

  const tag = STATUS_TAG[app.status] || STATUS_TAG.DRAFT;

  return (
    <div style={{ maxWidth: 760 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <ShieldCheck size={18} color="var(--fk-primary)" />
        <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--fk-text-primary)', margin: 0 }}>
          {isAgent ? 'Agent verification' : 'Business verification'}
        </h2>
        <Tag color={tag.color} style={{ marginLeft: 4 }}>{tag.label}</Tag>
      </div>

      {app.status === 'APPROVED' && (
        <Alert
          type="success" showIcon icon={<CheckCircle2 size={16} />}
          message="You're verified"
          description="Your account is active. Contact support if any of these details change."
          style={{ marginBottom: 20 }}
        />
      )}
      {(app.status === 'SUBMITTED' || app.status === 'IN_REVIEW') && (
        <Alert
          type="info" showIcon icon={<Clock size={16} />}
          message="Under review"
          description="We're checking your application. You'll be notified here when it's decided."
          style={{ marginBottom: 20 }}
        />
      )}
      {app.status === 'MORE_INFO' && (
        <Alert
          type="warning" showIcon
          message="We need a few changes"
          description={app.rejectionReason || 'Please review your details and documents, then resubmit.'}
          style={{ marginBottom: 20 }}
        />
      )}
      {app.status === 'REJECTED' && (
        <Alert
          type="error" showIcon
          message="Application declined"
          description={<>
            {app.rejectionReason || 'Your application was not approved.'}
            <div style={{ marginTop: 6, fontSize: 12 }}>You can update the details below and resubmit.</div>
          </>}
          style={{ marginBottom: 20 }}
        />
      )}

      <Form form={form} layout="vertical" disabled={!editable} requiredMark={false}>
        <Divider orientation="left" style={{ margin: '4px 0 16px' }}>Contact</Divider>
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="legalName" label={isAgent ? 'Full legal name' : 'Registered business name'}>
              <Input placeholder={isAgent ? 'As on your national ID' : 'As on the registration certificate'} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="contactEmail" label="Contact email"><Input type="email" /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="contactPhone" label="Contact phone"><Input placeholder="+880…" /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="countryCode" label="Country"><Input placeholder="BD" maxLength={2} /></Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="addressLine" label={isAgent ? 'Residential address' : 'Business address'}>
              <Input placeholder="Street, area" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="city" label="City / district"><Input /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="postalCode" label="Postal code"><Input /></Form.Item>
          </Col>
        </Row>

        {isAgent ? (
          <>
            <Divider orientation="left" style={{ margin: '4px 0 16px' }}>Identity</Divider>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item name="dateOfBirth" label="Date of birth">
                  <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" disabledDate={(d) => d && d.isAfter(dayjs())} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="nationalIdNumber" label="National ID number"><Input /></Form.Item>
              </Col>
            </Row>
          </>
        ) : (
          <>
            <Divider orientation="left" style={{ margin: '4px 0 16px' }}>Business</Divider>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item name="businessName" label="Legal business name"><Input /></Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="registrationNo" label="Registration / trade licence no."><Input /></Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="businessCategory" label="Business category">
                  <Input placeholder="e.g. SaaS, digital goods, marketplace" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="ownerName" label="Beneficial owner"><Input /></Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="website" label="Website"><Input placeholder="https://" /></Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="expectedMonthlyVolumeUsd" label="Expected monthly volume (USD)">
                  <InputNumber style={{ width: '100%' }} min={0} step={1000} controls={false} />
                </Form.Item>
              </Col>
              <Col xs={24}>
                <Form.Item name="useCase" label="What are you building?">
                  <Input.TextArea rows={3} placeholder="A sentence or two about how you'll use FastKesh." />
                </Form.Item>
              </Col>
            </Row>
          </>
        )}

        <Divider orientation="left" style={{ margin: '4px 0 16px' }}>Settlement bank</Divider>
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="bankName" label="Bank name"><Input /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="bankAccountName" label="Account holder name"><Input /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="bankAccountNumber" label="Account number"><Input /></Form.Item>
          </Col>
        </Row>
      </Form>

      <Divider orientation="left" style={{ margin: '4px 0 16px' }}>Documents</Divider>
      <div style={{ fontSize: 12.5, color: 'var(--fk-text-muted)', marginBottom: 12 }}>
        PDF, JPG, PNG or WebP · up to 8&nbsp;MB each.
      </div>
      <Space direction="vertical" size={12} style={{ display: 'flex' }}>
        {docTypes.map((dt) => {
          const items = docsByType[dt.key] || [];
          return (
            <div key={dt.key} style={{
              border: '1px solid var(--fk-border-light)', borderRadius: 'var(--fk-radius-md)',
              padding: '12px 14px', background: 'var(--fk-surface)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>
                  {dt.label}{dt.required && <span style={{ color: 'var(--fk-danger)' }}> *</span>}
                </div>
                {editable && (
                  <Upload beforeUpload={doUpload(dt.key)} showUploadList={false}
                          accept=".pdf,.jpg,.jpeg,.png,.webp">
                    <Button size="small" icon={<UploadCloud size={13} />}>Upload</Button>
                  </Upload>
                )}
              </div>
              {items.length > 0 && (
                <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {items.map((d) => (
                    <div key={d.id} style={{
                      display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5,
                      color: 'var(--fk-text-secondary)',
                    }}>
                      <FileText size={13} />
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {d.fileName}
                      </span>
                      <span style={{ color: 'var(--fk-text-muted)' }}>{kb(d.sizeBytes)}</span>
                      {editable && (
                        <Button type="text" size="small" danger icon={<Trash2 size={13} />}
                                onClick={() => removeDoc(d.id)} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </Space>

      {editable && (
        <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
          <Button onClick={save} loading={saving}>Save draft</Button>
          <Button type="primary" icon={<Send size={14} />} onClick={submit} loading={submitting}>
            {app.status === 'DRAFT' ? 'Submit for review' : 'Resubmit'}
          </Button>
        </div>
      )}
    </div>
  );
}
