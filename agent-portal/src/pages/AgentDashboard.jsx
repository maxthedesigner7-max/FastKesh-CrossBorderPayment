import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography, Space, Row, Col, Tag, Progress, Button, List,
  App, Divider, Badge, Modal, Form, InputNumber, Select, Input,
  Tooltip, Spin
} from 'antd';
import {
  PlusCircle,
  Wallet,
  Banknote,
  TrendingUp,
  ShieldCheck,
  Zap,
  ArrowDownLeft,
  ArrowUpRight,
  UserCheck,
  Coins,
  Calendar,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { KpiCard } from '../components/FKComponents';
import { getAgentDashboard, getCommissionHistory, submitDepositRequest, verifyTransaction, getDeposits, getForecast } from '../api';
import { fmt, fmtUSD, fmtBDT, usdToBdt, bdtToUsd } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text } = Typography;

export default function AgentDashboard({ user }) {
  const [data, setData] = useState(null);
  const [commissions, setCommissions] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commLoading, setCommLoading] = useState(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositForm] = Form.useForm();
  const { message } = App.useApp();
  const navigate = useNavigate();

  const [forecast, setForecast] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashboard, deps, forecastData] = await Promise.all([
        getAgentDashboard(),
        getDeposits(),
        getForecast()
      ]);
      setData(dashboard);
      setDeposits(deps);
      setForecast(forecastData);
    } catch (e) {
      message.error("Couldn't load your dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadCommissions();
    const id = setInterval(loadData, 30000);
    return () => clearInterval(id);
  }, []);

  const loadCommissions = async () => {
    setCommLoading(true);
    try {
      const res = await getCommissionHistory();
      setCommissions(res);
    } catch (e) {
      console.error(e);
    } finally {
      setCommLoading(false);
    }
  };

  const [isFulfillModalOpen, setIsFulfillModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [selectedTxnId, setSelectedTxnId] = useState(null);
  const [fulfillForm] = Form.useForm();

  const handleDepositSubmit = async (values) => {
    try {
      await submitDepositRequest(values);
      message.success('Float request submitted. An admin will review it shortly.');
      setIsDepositModalOpen(false);
      depositForm.resetFields();
      loadData();
    } catch (e) {
      message.error("Couldn't submit your float request");
    }
  };

  const openFulfillModal = (e, id) => {
    e.stopPropagation();
    setSelectedTxnId(id);
    setIsFulfillModalOpen(true);
  };

  const openDetailModal = (txn) => {
    setSelectedTxn(txn);
    setIsDetailModalOpen(true);
  };

  const handleVerifyTransaction = async (values) => {
    try {
      message.loading({ content: 'Confirming payout…', key: 'verify', duration: 0 });
      await verifyTransaction(selectedTxnId, {
        providerReference: values.providerReference,
        provider: values.provider
      });
      message.success({ content: 'Payout confirmed. Funds delivered locally.', key: 'verify', duration: 3 });
      setIsFulfillModalOpen(false);
      fulfillForm.resetFields();
      setSelectedTxnId(null);
      loadData();
      loadCommissions();
    } catch (e) {
      message.error({ content: "Couldn't confirm the payout: " + (e.message || 'unknown error'), key: 'verify', duration: 3 });
    }
  };

  const inFlightAmount = deposits
    .filter(d => d.status === 'PENDING')
    .reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);

  const isInitialLoading = loading && !data;

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }} className="fade-in">
      {isInitialLoading ? (
        <div style={{ padding: '60px 0', textAlign: 'center' }}>
          <Spin size="large" />
          <div style={{ marginTop: 16, color: 'var(--fk-text-muted)' }}>Loading your dashboard…</div>
        </div>
      ) : (
        <>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
            <h1 className="fk-page-title" style={{ margin: 0 }}>Dashboard</h1>
            <Badge status="success" text={<span style={{ fontSize: 11.5, color: 'var(--fk-success)', fontWeight: 500 }}>Online</span>} />
          </div>
          <p className="fk-page-subtitle" style={{ margin: 0 }}>
            Your operating float, plus live customer deposits and withdrawals
          </p>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
           <div className="fk-card" style={{
             background: 'var(--fk-surface)',
             padding: '24px',
             border: '1px solid var(--fk-border)',
             borderRadius: 12,
             height: '100%',
             display: 'flex',
             flexDirection: 'column',
             justifyContent: 'space-between'
           }}>
             <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--fk-success-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                         <Wallet size={14} color="var(--fk-success)" />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)' }}>Available float</span>
                   </div>
                   <Button
                    type="primary"
                    size="small"
                    icon={<PlusCircle size={14} />}
                    onClick={() => setIsDepositModalOpen(true)}
                    style={{ borderRadius: 8, height: 30, paddingInline: 16 }}
                   >
                     Add funds
                   </Button>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: 30, fontWeight: 700, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                    ${fmt(data?.currentBalance)}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--fk-text-muted)' }}>USD</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--fk-text-secondary)', fontWeight: 600, marginBottom: 8 }}>
                  ≈ {fmtBDT(usdToBdt(data?.currentBalance))}
                </div>
                <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Available for customer payouts</div>
             </div>

             <div style={{ marginTop: 24, padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 10, border: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 4 }}>In flight (pending)</div>
                    <div style={{ color: 'var(--fk-text-primary)', fontSize: 14, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      ${fmt(inFlightAmount)}
                      <span style={{ fontSize: 10, color: 'var(--fk-text-muted)', marginLeft: 4 }}>/ {fmtBDT(usdToBdt(inFlightAmount))}</span>
                    </div>
                </div>
                <Divider type="vertical" style={{ height: 30, borderColor: 'var(--fk-border)', margin: '0 20px' }} />
                <div style={{ flex: 1 }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 4 }}>Daily float limit</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ color: (data?.floatLimit > 0 && (data?.currentBalance / data.floatLimit) < 0.15) ? 'var(--fk-danger)' : 'var(--fk-text-primary)', fontSize: 14, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>${fmt(data?.floatLimit || 0)}</div>
                      <Progress
                        percent={data?.floatLimit > 0 ? (data?.currentBalance / data.floatLimit) * 100 : 0}
                        showInfo={false}
                        strokeColor={(data?.floatLimit > 0 && (data?.currentBalance / data.floatLimit) < 0.15) ? 'var(--fk-danger)' : 'var(--fk-success)'}
                        trailColor="var(--fk-border)"
                        size={[null, 4]}
                        style={{ flex: 1 }}
                      />
                   </div>
                </div>
             </div>
           </div>
        </Col>

        <Col xs={24} lg={12}>
           <Row gutter={[16, 16]}>
              <Col span={12}>
                 <KpiCard
                   title="7-day volume forecast"
                   value={fmtBDT(forecast?.projectedNextWeek)}
                   icon={Coins}
                   iconBg="var(--fk-primary-soft)"
                   iconColor="var(--fk-primary)"
                   subValue={`≈ ${fmtUSD(bdtToUsd(forecast?.projectedNextWeek))}`}
                 />
              </Col>
              <Col span={12}>
                 <KpiCard
                   title="This week's earnings"
                   value={fmtUSD(data?.weekCommission)}
                   icon={Calendar}
                   iconBg="var(--fk-info-soft)"
                   iconColor="var(--fk-info)"
                   subValue={`≈ ${fmtBDT(usdToBdt(data?.weekCommission))}`}
                 />
              </Col>
              <Col span={12}>
                 <KpiCard
                   title="Today's commission"
                   value={fmtUSD(data?.todayCommission)}
                   icon={TrendingUp}
                   iconBg="var(--fk-success-soft)"
                   iconColor="var(--fk-success)"
                   subValue={`≈ ${fmtBDT(usdToBdt(data?.todayCommission))}`}
                 />
              </Col>
              <Col span={12}>
                 <KpiCard
                   title="Customers served"
                   value={data?.todayCustomers || 0}
                   icon={UserCheck}
                   iconBg="var(--fk-info-soft)"
                   iconColor="var(--fk-info)"
                   subValue="today"
                 />
              </Col>
           </Row>
        </Col>
      </Row>

      <Row gutter={[20, 20]}>
        {/* Recent deposits */}
        <Col span={12}>
          <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ArrowDownLeft size={16} color="var(--fk-success)" />
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Recent deposits</span>
               </div>
               <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--fk-success)', animation: 'pulse 1.5s infinite' }}></div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-success)' }}>Live</span>
               </div>
            </div>

            <List
              dataSource={data?.recentTransactions || []}
              renderItem={item => {
                const isAssigned = item.status === 'ASSIGNED';
                const p = (item.provider || '').toLowerCase();
                let pColor = 'var(--fk-text-muted)'; let pName = 'DT';
                if (p.includes('bkash')) { pColor = '#d1005e'; pName = 'bK'; }
                else if (p.includes('nagad')) { pColor = '#f97316'; pName = 'NG'; }
                else if (p.includes('rocket')) { pColor = '#8b5cf6'; pName = 'RK'; }

                return (
                <div
                  style={{
                    padding: '10px 20px',
                    borderBottom: '1px solid var(--fk-border)',
                    background: isAssigned ? 'var(--fk-warning-soft)' : 'transparent',
                    borderLeft: isAssigned ? '3px solid var(--fk-warning)' : '3px solid transparent',
                    transition: 'background 0.15s ease',
                    cursor: "pointer"
                  }}
                  className="terminal-row" onClick={() => openDetailModal(item)}
                >
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Space size={12}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: pColor, color: '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 600, fontSize: 14, border: '1px solid var(--fk-border)'
                        }}>
                          {pName}
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{item.customer}</div>
                          <div style={{ fontSize: 10, color: 'var(--fk-text-secondary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <Clock size={10} /> {dayjs(item.time).format('HH:mm:ss')}
                          </div>
                        </div>
                      </Space>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>{fmtBDT(item.amount)}</div>
                         <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 600 }}>≈ {fmtUSD(bdtToUsd(item.amount))}</div>
                         <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
                           {item.commission > 0 && (
                             <Tooltip title="Your commission">
                               <div style={{
                                 background: 'var(--fk-success-soft)',
                                 color: 'var(--fk-success)',
                                 fontSize: 9,
                                 fontWeight: 600,
                                 padding: '2px 6px',
                                 borderRadius: 4,
                                 display: 'flex',
                                 alignItems: 'center',
                                 gap: 4
                                }}>
                                 <Coins size={10} />
                                 +{fmtUSD(item.commission)}
                                 <span style={{ fontSize: 8, opacity: 0.6, marginLeft: 2 }}>/ {fmtBDT(usdToBdt(item.commission))}</span>
                               </div>
                             </Tooltip>
                           )}

                           {item.status === 'ASSIGNED' ? (
                              <Button
                                type="primary"
                                size="small"
                                onClick={(e) => openFulfillModal(e, item.id)}
                                style={{ height: 24, fontSize: 11, borderRadius: 6, paddingInline: 10 }}
                              >
                                Fulfill
                              </Button>
                           ) : (
                              <Tag color={item.status === 'COMPLETED' ? 'success' : 'default'} style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 600, border: 'none', padding: '2px 8px' }}>
                                {item.status}
                              </Tag>
                           )}
                         </div>
                      </div>
                   </div>
                </div>
              )}}
              locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center' }}><Text type="secondary" style={{ fontSize: 12 }}>No recent deposits</Text></div> }}
            />
            <Button
              type="text"
              block
              style={{ height: 40, fontSize: 12, fontWeight: 600, color: 'var(--fk-primary)', background: 'var(--fk-bg)', borderRadius: 0, borderTop: '1px solid var(--fk-border)' }}
              onClick={() => navigate('/operations/deposits')}
            >
              View all deposits <ExternalLink size={12} style={{ marginLeft: 8 }} />
            </Button>
          </div>
        </Col>

        {/* Recent withdrawals */}
        <Col span={12}>
          <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ArrowUpRight size={16} color="var(--fk-info)" />
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Recent withdrawals</span>
               </div>
               <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--fk-info)', animation: 'pulse 1.5s infinite' }}></div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-info)' }}>Live</span>
               </div>
            </div>

            <List
              dataSource={data?.recentWithdrawals || []}
              renderItem={item => {
                const isAssigned = item.status === 'PENDING';
                const p = (item.bankName || '').toLowerCase();
                let pColor = 'var(--fk-text-muted)'; let pName = 'WD';
                if (p.includes('bkash')) { pColor = '#d1005e'; pName = 'bK'; }
                else if (p.includes('nagad')) { pColor = '#f97316'; pName = 'NG'; }
                else if (p.includes('rocket')) { pColor = '#8b5cf6'; pName = 'RK'; }
                else if (p.includes('brac')) { pColor = '#2563eb'; pName = 'BR'; }

                return (
                <div
                  style={{
                    padding: '10px 20px',
                    borderBottom: '1px solid var(--fk-border)',
                    background: isAssigned ? 'var(--fk-warning-soft)' : 'transparent',
                    borderLeft: isAssigned ? '3px solid var(--fk-warning)' : '3px solid transparent',
                    transition: 'background 0.15s ease',
                    cursor: "pointer"
                  }}
                  className="terminal-row" onClick={() => openDetailModal(item)}
                >
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Space size={12}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: pColor, color: '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 600, fontSize: 14, border: '1px solid var(--fk-border)'
                        }}>
                          {pName}
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{item.id?.substring(0, 8).toUpperCase() || item.merchantName}</div>
                          <div style={{ fontSize: 10, color: 'var(--fk-text-secondary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <Clock size={10} /> {dayjs(item.time).format('HH:mm:ss')}
                          </div>
                        </div>
                      </Space>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>{fmtBDT(item.amount)}</div>
                         <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 600 }}>≈ {fmtUSD(bdtToUsd(item.amount))}</div>
                         <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
                           <Tag color={['COMPLETED', 'APPROVED'].includes(item.status) ? 'success' : (item.status === 'PENDING' ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 600, border: 'none', padding: '2px 8px' }}>
                             {item.status}
                           </Tag>
                         </div>
                      </div>
                   </div>
                </div>
              )}}
              locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center' }}><Text type="secondary" style={{ fontSize: 12 }}>No recent withdrawals</Text></div> }}
            />
            <Button
              type="text"
              block
              style={{ height: 40, fontSize: 12, fontWeight: 600, color: 'var(--fk-primary)', background: 'var(--fk-bg)', borderRadius: 0, borderTop: '1px solid var(--fk-border)' }}
              onClick={() => navigate('/operations/withdrawals')}
            >
              View all withdrawals <ExternalLink size={12} style={{ marginLeft: 8 }} />
            </Button>
          </div>
        </Col>
      </Row>

      <style dangerouslySetInnerHTML={{ __html: `
        .terminal-row:hover { background: var(--fk-surface-2) !important; }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.5; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}} />
        </>
      )}

      {/* Add float modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Banknote size={18} color="var(--fk-primary)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Add operating float</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)' }}>Request additional float from the admin team</div>
            </div>
          </div>
        }
        open={isDepositModalOpen}
        onCancel={() => setIsDepositModalOpen(false)}
        onOk={() => depositForm.submit()}
        okText="Submit request"
        width={440}
        centered
        okButtonProps={{ style: { height: 40, borderRadius: 8 } }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8 } }}
        forceRender
      >
        <Form form={depositForm} layout="vertical" onFinish={handleDepositSubmit} style={{ marginTop: 20 }}>
          <Form.Item name="amount" label="Amount (USD)" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%', height: 40, borderRadius: 8, fontSize: 15 }} prefix={<span style={{ color: 'var(--fk-text-muted)' }}>$</span>} placeholder="1,000.00" />
          </Form.Item>
          <Form.Item name="paymentMethod" label="Settlement rail" initialValue="CRYPTO_USDT">
            <Select size="large" style={{ height: 40 }} options={[
              { label: 'USDT (TRC-20)', value: 'CRYPTO_USDT' },
              { label: 'USDC (ERC-20)', value: 'CRYPTO_USDC' },
              { label: 'Standard bank wire', value: 'BANK_WIRE' }
            ]} />
          </Form.Item>
          <Form.Item name="referenceId" label="Transaction hash or reference" rules={[{ required: true }]}>
            <Input size="large" style={{ height: 40, borderRadius: 8, fontFamily: 'var(--fk-font-mono)' }} placeholder="0x..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Confirm payout modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-success-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={18} color="var(--fk-success)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Confirm payout</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)' }}>Confirm you've delivered the local payout to the customer</div>
            </div>
          </div>
        }
        open={isFulfillModalOpen}
        onCancel={() => {
          setIsFulfillModalOpen(false);
          fulfillForm.resetFields();
        }}
        onOk={() => fulfillForm.submit()}
        okText="Confirm delivery"
        width={440}
        centered
        okButtonProps={{ style: { height: 40, borderRadius: 8 } }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8 } }}
        forceRender
      >
        <Form form={fulfillForm} layout="vertical" onFinish={handleVerifyTransaction} style={{ marginTop: 20 }}>
          <Form.Item name="provider" label="Delivery method" initialValue="BKASH">
            <Select size="large" style={{ height: 40 }} options={[
              { label: 'bKash', value: 'BKASH' },
              { label: 'Nagad', value: 'NAGAD' },
              { label: 'Rocket', value: 'ROCKET' },
              { label: 'Cash pickup', value: 'CASH_PICKUP' }
            ]} />
          </Form.Item>
          <Form.Item name="providerReference" label="Receipt reference or transaction ID" rules={[{ required: true, message: 'Please enter a valid reference' }]}>
            <Input size="large" style={{ height: 40, borderRadius: 8, fontFamily: 'var(--fk-font-mono)' }} placeholder="e.g. TXN-982312" />
          </Form.Item>
          <div style={{ marginTop: 12, padding: '12px 16px', background: 'var(--fk-warning-soft)', borderRadius: 8, display: 'flex', gap: 10 }}>
             <Zap size={16} color="var(--fk-warning)" style={{ flexShrink: 0, marginTop: 2 }} />
             <span style={{ fontSize: 11.5, color: 'var(--fk-warning)', fontWeight: 500 }}>Confirming moves USD from your float to the merchant. This can't be undone.</span>
          </div>
        </Form>
      </Modal>

      {/* Transaction detail modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
              <Zap size={18} color="var(--fk-text-secondary)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Transaction details</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)', fontFamily: 'var(--fk-font-mono)' }}>
                {selectedTxn?.id?.toUpperCase() || 'TXN-N/A'}
              </div>
            </div>
          </div>
        }
        open={isDetailModalOpen}
        onCancel={() => {
          setIsDetailModalOpen(false);
          setSelectedTxn(null);
        }}
        footer={[
          <Button key="close" type="primary" onClick={() => setIsDetailModalOpen(false)} style={{ height: 40, borderRadius: 8, paddingInline: 24 }}>
            Done
          </Button>
        ]}
        width={500}
        centered
        className="transaction-detail-modal"
      >
        {selectedTxn && (
          <div style={{ marginTop: 24 }}>
            <Row gutter={[24, 24]}>
              <Col span={24}>
                <div style={{ background: 'var(--fk-surface-2)', borderRadius: 12, padding: 20, border: '1px solid var(--fk-border-light)' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)' }}>Status</span>
                      <Tag color={(selectedTxn.status === 'COMPLETED' || selectedTxn.state === 'COMPLETED') ? 'success' : (['ASSIGNED', 'PENDING', 'VERIFIED'].includes(selectedTxn.status || selectedTxn.state) ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 11, fontWeight: 600, padding: '4px 10px', border: 'none' }}>
                        {selectedTxn.status || selectedTxn.state || 'Unknown'}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
                            {fmtBDT(selectedTxn.amount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Local payout (BDT)</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--fk-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                            {fmtUSD(selectedTxn.usdAmount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Amount (USD)</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Merchant</div>
                   <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{selectedTxn.merchantName || 'Unknown merchant'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500, fontFamily: 'var(--fk-font-mono)' }}>ID: {selectedTxn.merchantId?.substring(0, 8) || 'N/A'}</div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Customer</div>
                   <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{selectedTxn.customer || 'Direct customer'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Corridor: {selectedTxn.currency}</div>
                </div>
              </Col>

              <Col span={24}>
                <Divider style={{ margin: '8px 0' }} />
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Exchange rate</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Zap size={14} color="var(--fk-warning)" />
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>1 USD = {selectedTxn.fxRate || (selectedTxn.usdAmount > 0 ? (selectedTxn.amount / selectedTxn.usdAmount).toFixed(4) : 'N/A')} {selectedTxn.currency}</span>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Your commission</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Coins size={14} color="var(--fk-success)" />
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-success)' }}>+{fmtUSD(selectedTxn.commission)}</span>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 10, border: '1px dashed var(--fk-border)' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 8 }}>Delivery proof</div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-secondary)', fontFamily: 'var(--fk-font-mono)' }}>
                         {selectedTxn.providerReference || 'Not submitted'}
                      </div>
                      <Tag style={{ borderRadius: 6, fontSize: 10, fontWeight: 600, background: 'var(--fk-border)', border: 'none' }}>
                         {selectedTxn.provider?.toUpperCase() || 'DIRECT'}
                      </Tag>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={14} color="var(--fk-text-muted)" />
                      <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Initiated: {dayjs(selectedTxn.time).format('MMM D, YYYY HH:mm')}</span>
                   </div>
                   {selectedTxn.status === 'COMPLETED' && (
                     <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ShieldCheck size={14} color="var(--fk-success)" />
                        <span style={{ fontSize: 11, color: 'var(--fk-success)', fontWeight: 600 }}>Settled</span>
                     </div>
                   )}
                </div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>

    </Space>
  );
}
