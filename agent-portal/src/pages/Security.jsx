import React, { useState, useEffect } from 'react';
import {
  Typography, Space, Row, Col, Form, Input, Button,
  Switch, Tag, Table, Popconfirm, Divider, App, Progress, Modal, Spin
} from 'antd';
import {
  Lock, ShieldCheck, Smartphone, Monitor, AlertTriangle,
  CheckCircle2, XCircle, Clock, LogOut, ShieldAlert
} from 'lucide-react';
import { 
  changePassword, getSessions, revokeSession, 
  setupMfa, verifyMfa, disableMfa, getMe 
} from '../api';
import { QRCodeSVG } from 'qrcode.react';

const { Title, Text } = Typography;

// Password strength calculator
function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: '' };
  let score = 0;
  if (password.length >= 8)  score += 20;
  if (password.length >= 12) score += 10;
  if (/[A-Z]/.test(password)) score += 20;
  if (/[0-9]/.test(password)) score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 30;
  if (score < 30)  return { score, label: 'Weak',   color: 'var(--fk-danger)' };
  if (score < 60)  return { score, label: 'Fair',   color: 'var(--fk-warning)' };
  if (score < 80)  return { score, label: 'Good',   color: 'var(--fk-info)' };
  return             { score, label: 'Strong', color: '#10b981' };
}

const formatDate = (dateVal) => {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

export default function Security() {
  const [pwForm]  = Form.useForm();
  const [newPw,   setNewPw]   = useState('');
  const [saving,  setSaving]  = useState(false);
  const [twoFA,   setTwoFA]   = useState(false);
  const { message } = App.useApp();
  
  // MFA & Sessions State
  const [sessions, setSessions] = useState([]);
  const [sessLoading, setSessLoading] = useState(false);
  const [mfaModal, setMfaModal] = useState(false);
  const [mfaData, setMfaData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  const loadData = async () => {
    try {
      const user = await getMe();
      setTwoFA(user.twoFactorEnabled);
      loadSessions();
    } catch (err) {
      console.error(err);
    }
  };

  const loadSessions = async () => {
    setSessLoading(true);
    try {
      const data = await getSessions();
      setSessions(data);
    } catch {
      setSessions([]);
    } finally {
      setSessLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleChangePassword = async (values) => {
    setSaving(true);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword:     values.newPassword,
      });
      message.success('Password changed successfully!');
      pwForm.resetFields();
      setNewPw('');
    } catch (err) {
      message.error('Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleMfaSetup = async () => {
    try {
      const data = await setupMfa();
      setMfaData(data);
      setMfaModal(true);
    } catch (err) {
      message.error('Failed to initialize MFA setup');
    }
  };

  const handleMfaVerify = async () => {
    if (!mfaCode) return;
    setVerifying(true);
    try {
      await verifyMfa(mfaCode);
      message.success('MFA enabled successfully');
      setMfaModal(false);
      setMfaCode('');
      setTwoFA(true);
    } catch (err) {
      message.error('Invalid verification code');
    } finally {
      setVerifying(false);
    }
  };

  const handleDisableMfa = async () => {
    try {
      await disableMfa();
      message.success('MFA disabled');
      setTwoFA(false);
    } catch (err) {
      message.error('Failed to disable MFA');
    }
  };

  const handleRevoke = async (id) => {
    try {
      await revokeSession(id);
      message.success('Session revoked');
      loadSessions();
    } catch (err) {
      message.error('Failed to revoke session');
    }
  };

  const strength = getPasswordStrength(newPw);

  const sessionColumns = [
    {
      title: 'Device / IP',
      dataIndex: 'device',
      render: (device, record) => (
        <Space size={12}>
          <div style={{ padding: 10, background: 'var(--fk-surface-2)', borderRadius: 8 }}>
            <Monitor size={16} color="#64748b" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--fk-text-primary)' }}>{device || 'Agent Terminal'}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontFamily: 'monospace' }}>{record.ipAddress}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Last Active',
      dataIndex: 'lastActiveAt',
      render: (val) => <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{formatDate(val)}</span>
    },
    {
      title: 'Status',
      dataIndex: 'id',
      render: () => <Tag color="success">ACTIVE</Tag>
    },
    {
      title: 'Actions',
      dataIndex: 'id',
      align: 'right',
      render: (id) => (
        <Popconfirm title="Revoke this session?" onConfirm={() => handleRevoke(id)}>
          <Button type="text" danger icon={<LogOut size={14} />} size="small">Revoke</Button>
        </Popconfirm>
      )
    }
  ];

  const isInitialLoading = sessLoading && sessions.length === 0;

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }} className="fade-in">
      {isInitialLoading ? (
        <div style={{ padding: '60px 0', textAlign: 'center' }}>
          <Spin size="large" />
          <div style={{ marginTop: 16, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Syncing Terminal Node...</div>
        </div>
      ) : (
        <>
          <div style={{ marginBottom: 4 }}>
            <h2 className="fk-page-title" style={{ margin: 0 }}>Security Control</h2>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Audit your terminal access and manage multi-factor verification</div>
          </div>

          <Row gutter={[24, 24]}>
            <Col xs={24} lg={12}>
              <div className="fk-card" style={{ padding: '32px', height: '100%' }}>
                <Title level={4}>Change Password</Title>
                <Form form={pwForm} layout="vertical" onFinish={handleChangePassword} requiredMark={false}>
                  <Form.Item label="Current Password" name="currentPassword" rules={[{ required: true }]}>
                    <Input.Password size="large" style={{ borderRadius: 10 }} />
                  </Form.Item>
                  <Form.Item label="New Password" name="newPassword" rules={[{ required: true, min: 8 }]}>
                    <Input.Password size="large" style={{ borderRadius: 10 }} onChange={e => setNewPw(e.target.value)} />
                  </Form.Item>

                  {newPw && (
                    <div style={{ marginBottom: 24 }}>
                      <Progress percent={strength.score} strokeColor={strength.color} showInfo={false} />
                      <Text style={{ fontSize: 11, color: strength.color, fontWeight: 700 }}>{strength.label.toUpperCase()} ENTROPY</Text>
                    </div>
                  )}

                  <Button type="primary" htmlType="submit" loading={saving} size="large" block style={{ background: '#0f172a', border: 'none', height: 48, borderRadius: 10 }}>
                    Update Credentials
                  </Button>
                </Form>
              </div>
            </Col>

            <Col xs={24} lg={12}>
              <div className="fk-card" style={{ padding: '32px', height: '100%' }}>
                <Title level={4}>Multi-Factor (2FA)</Title>
                {twoFA ? (
                   <div style={{ padding: 24, background: 'var(--fk-success-soft)', borderRadius: 16, border: '1px solid #bbf7d0', marginBottom: 24 }}>
                      <Space align="start" size={16}>
                        <ShieldCheck size={24} color="var(--fk-success)" />
                        <div>
                          <div style={{ fontWeight: 800, color: '#166534' }}>MFA PROTECTED</div>
                          <div style={{ fontSize: 12, color: '#15803d' }}>Your terminal is fortified with TOTP verification.</div>
                          <Button danger type="link" onClick={handleDisableMfa} style={{ padding: 0, marginTop: 8 }}>Disable Security</Button>
                        </div>
                      </Space>
                   </div>
                ) : (
                   <div style={{ padding: 24, background: '#fffbeb', borderRadius: 16, border: '1px solid var(--fk-warning-soft)', marginBottom: 24 }}>
                      <Space align="start" size={16}>
                        <ShieldAlert size={24} color="var(--fk-warning)" />
                        <div>
                          <div style={{ fontWeight: 800, color: '#92400e' }}>MFA INACTIVE</div>
                          <div style={{ fontSize: 12, color: '#b45309' }}>Enable 2FA to prevent unauthorized terminal access.</div>
                          <Button type="primary" onClick={handleMfaSetup} style={{ background: '#92400e', border: 'none', marginTop: 12, borderRadius: 8 }}>Enable MFA</Button>
                        </div>
                      </Space>
                   </div>
                )}
              </div>
            </Col>
          </Row>

          <div className="fk-card" style={{ padding: 24 }}>
            <Title level={5}>Active Terminal Nodes</Title>
            <Table
              rowKey="id"
              dataSource={sessions}
              columns={sessionColumns}
              loading={sessLoading}
              pagination={false}
              size="middle"
            />
          </div>

          <Modal
            title="Terminal Security Protocol"
            open={mfaModal}
            onCancel={() => setMfaModal(false)}
            footer={null}
            width={400}
            centered
            styles={{ body: { padding: 32, textAlign: 'center' } }}
          >
            <Text style={{ fontWeight: 600, color: 'var(--fk-text-muted)', display: 'block', marginBottom: 20 }}>Scan QR Code with your Authenticator app</Text>
            <div style={{ padding: 16, background: '#fff', borderRadius: 16, border: '1px solid var(--fk-border)', display: 'inline-block', marginBottom: 24 }}>
              {mfaData && <QRCodeSVG value={mfaData.qrUri} size={200} />}
            </div>
            <Input 
              size="large" 
              placeholder="000000" 
              maxLength={6} 
              value={mfaCode}
              onChange={e => setMfaCode(e.target.value)}
              style={{ height: 56, fontSize: 24, textAlign: 'center', fontWeight: 900, borderRadius: 12, marginBottom: 24 }}
            />
            <Button 
              type="primary" 
              block 
              size="large" 
              loading={verifying}
              onClick={handleMfaVerify}
              style={{ height: 52, borderRadius: 12, fontWeight: 700, background: '#0f172a' }}
            >
              Activate 2FA
            </Button>
          </Modal>
        </>
      )}
    </Space>
  );
}