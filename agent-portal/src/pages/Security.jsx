import React, { useState, useEffect } from 'react';
import {
  Typography, Space, Row, Col, Form, Input, Button,
  Tag, Table, Popconfirm, App, Progress, Modal, Spin
} from 'antd';
import { ShieldCheck, Monitor, LogOut, ShieldAlert } from 'lucide-react';
import {
  changePassword, getSessions, revokeSession,
  setupMfa, verifyMfa, disableMfa, getMe
} from '../api';
import { QRCodeSVG } from 'qrcode.react';
import MfaCodeModal from '@fastkesh/shared/MfaCodeModal.jsx';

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
  return             { score, label: 'Strong', color: 'var(--fk-success)' };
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

  // MFA & sessions state
  const [sessions, setSessions] = useState([]);
  const [sessLoading, setSessLoading] = useState(false);
  const [mfaModal, setMfaModal] = useState(false);
  const [mfaData, setMfaData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [disableMfaOpen, setDisableMfaOpen] = useState(false);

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
      message.success('Password updated.');
      pwForm.resetFields();
      setNewPw('');
    } catch (err) {
      message.error("Couldn't update your password");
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
      message.error("Couldn't start two-factor setup");
    }
  };

  const handleMfaVerify = async () => {
    if (!mfaCode) return;
    setVerifying(true);
    try {
      await verifyMfa(mfaCode);
      message.success('Two-factor is on.');
      setMfaModal(false);
      setMfaCode('');
      setTwoFA(true);
    } catch (err) {
      message.error('Invalid verification code');
    } finally {
      setVerifying(false);
    }
  };

  const handleDisableMfa = () => setDisableMfaOpen(true);

  const handleRevoke = async (id) => {
    try {
      await revokeSession(id);
      message.success('Session revoked');
      loadSessions();
    } catch (err) {
      message.error("Couldn't revoke that session");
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
            <Monitor size={16} color="var(--fk-text-muted)" />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--fk-text-primary)' }}>{device || 'This device'}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontFamily: 'var(--fk-font-mono)' }}>{record.ipAddress}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Last active',
      dataIndex: 'lastActiveAt',
      render: (val) => <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{formatDate(val)}</span>
    },
    {
      title: 'Status',
      dataIndex: 'id',
      render: () => <Tag color="success">Active</Tag>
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
          <div style={{ marginTop: 16, color: 'var(--fk-text-muted)' }}>Loading…</div>
        </div>
      ) : (
        <>
          <div style={{ marginBottom: 4 }}>
            <h2 className="fk-page-title" style={{ margin: 0 }}>Security</h2>
            <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Manage your password, two-factor authentication and active sessions</div>
          </div>

          <Row gutter={[24, 24]}>
            <Col xs={24} lg={12}>
              <div className="fk-card" style={{ padding: '32px', height: '100%' }}>
                <Title level={4}>Change password</Title>
                <Form form={pwForm} layout="vertical" onFinish={handleChangePassword} requiredMark={false}>
                  <Form.Item label="Current password" name="currentPassword" rules={[{ required: true }]}>
                    <Input.Password size="large" style={{ borderRadius: 8 }} />
                  </Form.Item>
                  <Form.Item label="New password" name="newPassword" rules={[{ required: true, min: 8 }]}>
                    <Input.Password size="large" style={{ borderRadius: 8 }} onChange={e => setNewPw(e.target.value)} />
                  </Form.Item>

                  {newPw && (
                    <div style={{ marginBottom: 24 }}>
                      <Progress percent={strength.score} strokeColor={strength.color} showInfo={false} />
                      <Text style={{ fontSize: 11, color: strength.color, fontWeight: 600 }}>{strength.label}</Text>
                    </div>
                  )}

                  <Button type="primary" htmlType="submit" loading={saving} size="large" block style={{ height: 44, borderRadius: 8 }}>
                    Update password
                  </Button>
                </Form>
              </div>
            </Col>

            <Col xs={24} lg={12}>
              <div className="fk-card" style={{ padding: '32px', height: '100%' }}>
                <Title level={4}>Two-factor authentication</Title>
                {twoFA ? (
                   <div style={{ padding: 24, background: 'var(--fk-success-soft)', borderRadius: 12, border: '1px solid var(--fk-success-soft)', marginBottom: 24 }}>
                      <Space align="start" size={16}>
                        <ShieldCheck size={24} color="var(--fk-success)" />
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--fk-success)' }}>Two-factor is on</div>
                          <div style={{ fontSize: 12, color: 'var(--fk-text-secondary)' }}>Your account is protected with an authenticator app.</div>
                          <Button danger type="link" onClick={handleDisableMfa} style={{ padding: 0, marginTop: 8 }}>Turn off two-factor</Button>
                        </div>
                      </Space>
                   </div>
                ) : (
                   <div style={{ padding: 24, background: 'var(--fk-warning-soft)', borderRadius: 12, marginBottom: 24 }}>
                      <Space align="start" size={16}>
                        <ShieldAlert size={24} color="var(--fk-warning)" />
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--fk-warning)' }}>Two-factor is off</div>
                          <div style={{ fontSize: 12, color: 'var(--fk-text-secondary)' }}>Add an authenticator app for an extra layer of security.</div>
                          <Button type="primary" onClick={handleMfaSetup} style={{ marginTop: 12, borderRadius: 8 }}>Turn on two-factor</Button>
                        </div>
                      </Space>
                   </div>
                )}
              </div>
            </Col>
          </Row>

          <div className="fk-card" style={{ padding: 24 }}>
            <Title level={5}>Active sessions</Title>
            <Table
              rowKey="id"
              dataSource={sessions}
              columns={sessionColumns}
              loading={sessLoading}
              pagination={false}
              size="middle"
            />
          </div>

          <MfaCodeModal
            open={disableMfaOpen}
            title="Turn off two-factor?"
            description="This makes your account less secure. Enter a current code from your authenticator app to confirm."
            okText="Turn off"
            danger
            onCancel={() => setDisableMfaOpen(false)}
            onConfirm={async (code) => {
              await disableMfa(code);
              setDisableMfaOpen(false);
              message.success('Two-factor turned off');
              setTwoFA(false);
            }}
          />

          <Modal
            title="Set up two-factor authentication"
            open={mfaModal}
            onCancel={() => setMfaModal(false)}
            footer={null}
            width={400}
            centered
            styles={{ body: { padding: 32, textAlign: 'center' } }}
          >
            <Text style={{ fontWeight: 600, color: 'var(--fk-text-muted)', display: 'block', marginBottom: 20 }}>Scan this QR code with your authenticator app</Text>
            <div style={{ padding: 16, background: '#ffffff', borderRadius: 12, border: '1px solid var(--fk-border)', display: 'inline-block', marginBottom: 24 }}>
              {mfaData && <QRCodeSVG value={mfaData.qrUri} size={200} />}
            </div>
            <Input
              size="large"
              placeholder="000000"
              maxLength={6}
              value={mfaCode}
              onChange={e => setMfaCode(e.target.value)}
              style={{ height: 52, fontSize: 22, textAlign: 'center', fontWeight: 700, borderRadius: 10, marginBottom: 24 }}
            />
            <Button
              type="primary"
              block
              size="large"
              loading={verifying}
              onClick={handleMfaVerify}
              style={{ height: 48, borderRadius: 8, fontWeight: 600 }}
            >
              Turn on two-factor
            </Button>
          </Modal>
        </>
      )}
    </Space>
  );
}
