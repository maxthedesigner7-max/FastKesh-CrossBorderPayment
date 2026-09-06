import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Typography, Space, Row, Col, Tag, Progress, Button, List, 
  Avatar, App, Divider, Badge, Modal, Form, InputNumber, Select, Input,
  Tabs, Card, Table, Tooltip, Spin
} from 'antd';
import { 
  PlusCircle, 
  Wallet, 
  Banknote,
  History as HistoryIcon,
  TrendingUp,
  MapPin,
  ShieldCheck,
  Zap,
  ArrowDownLeft,
  ArrowUpRight,
  UserCheck,
  Coins,
  Smartphone,
  ChevronRight,
  Activity,
  Award,
  Calendar,
  Clock,
  ExternalLink,
  Lock,
  HelpCircle
} from 'lucide-react';
import { KpiCard, TerminalBadge } from '../components/FKComponents';
import { getAgentDashboard, getCommissionHistory, submitDepositRequest, verifyTransaction, getDeposits, getForecast } from '../api';
import { fmt, fmtUSD, fmtBDT, usdToBdt, bdtToUsd } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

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
      message.error('Failed to load dashboard data');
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
      message.success('Deposit request submitted! Waiting for Admin approval.');
      setIsDepositModalOpen(false);
      depositForm.resetFields();
      loadData();
    } catch (e) {
      message.error('Failed to submit deposit request');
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
      message.loading({ content: 'Verifying and completing Atomic Swap...', key: 'verify', duration: 0 });
      await verifyTransaction(selectedTxnId, { 
        providerReference: values.providerReference, 
        provider: values.provider 
      });
      message.success({ content: 'Transaction Completed! Funds delivered locally.', key: 'verify', duration: 3 });
      setIsFulfillModalOpen(false);
      fulfillForm.resetFields();
      setSelectedTxnId(null);
      loadData();
      loadCommissions();
    } catch (e) {
      message.error({ content: 'Verification failed: ' + (e.message || 'Unknown error'), key: 'verify', duration: 3 });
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
          <div style={{ marginTop: 16, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Syncing Terminal Node...</div>
        </div>
      ) : (
        <>
      
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
              Command Console
            </h1>
            <Badge status="success" text={<span style={{ fontSize: 11, color: 'var(--fk-success)', fontWeight: 600 }}>TERMINAL ONLINE</span>} />
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--fk-text-muted)', margin: 0 }}>
            Global liquidity provisioning & transaction fulfillment
          </p>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
           <div className="fk-card" style={{ 
             background: 'var(--fk-surface)', 
             padding: '24px', 
             border: '1px solid var(--fk-border)',
             borderRadius: '16px',
             position: 'relative',
             overflow: 'hidden',
             height: '100%',
             display: 'flex',
             flexDirection: 'column',
             justifyContent: 'space-between'
           }}>
             <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                         <Wallet size={14} color="#10b981" />
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-muted)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Available Operating Float</span>
                   </div>
                   <Button 
                    type="primary" 
                    size="small" 
                    icon={<PlusCircle size={14} />}
                    onClick={() => setIsDepositModalOpen(true)}
                    style={{ background: '#10b981', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 10, height: 30, paddingInline: 16 }}
                   >
                     ADD LIQUIDITY
                   </Button>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: 36, fontWeight: 900, color: 'var(--fk-text-primary)', letterSpacing: '-1px', lineHeight: 1 }}>
                    ${fmt(data?.currentBalance)}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: '#10b981', letterSpacing: '1px' }}>USD</span>
                </div>
                <div style={{ fontSize: 12, color: '#10b981', fontWeight: 700, marginBottom: 8 }}>
                  ≈ {fmtBDT(usdToBdt(data?.currentBalance))}
                </div>
                <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Active liquidity pool for payouts</div>
             </div>

             <div style={{ position: 'relative', zIndex: 1, marginTop: 24, padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 4, letterSpacing: '0.5px' }}>In Flight (Pending)</div>
                    <div style={{ color: 'var(--fk-text-primary)', fontSize: 14, fontWeight: 800 }}>
                      ${fmt(inFlightAmount)}
                      <span style={{ fontSize: 10, color: 'var(--fk-text-muted)', marginLeft: 4 }}>/ {fmtBDT(usdToBdt(inFlightAmount))}</span>
                    </div>
                </div>
                <Divider type="vertical" style={{ height: 30, borderColor: 'var(--fk-border)', margin: '0 20px' }} />
                <div style={{ flex: 1 }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 4, letterSpacing: '0.5px' }}>Daily Limit Usage</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ color: (data?.floatLimit > 0 && (data?.currentBalance / data.floatLimit) < 0.15) ? 'var(--fk-danger)' : '#0f172a', fontSize: 14, fontWeight: 800 }}>${fmt(data?.floatLimit || 0)}</div>
                      <Progress 
                        percent={data?.floatLimit > 0 ? (data?.currentBalance / data.floatLimit) * 100 : 0} 
                        showInfo={false} 
                        strokeColor={(data?.floatLimit > 0 && (data?.currentBalance / data.floatLimit) < 0.15) ? 'var(--fk-danger)' : '#10b981'} 
                        trailColor="#e2e8f0" 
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
                   title="7D VOLUME FORECAST"
                   value={fmtBDT(forecast?.projectedNextWeek)}
                   icon={Coins}
                   trend={`≈ ${fmtUSD(bdtToUsd(forecast?.projectedNextWeek))}`}
                 />
              </Col>
              <Col span={12}>
                 <KpiCard
                   title="WEEK'S EARNINGS"
                   value={fmtUSD(data?.weekCommission)}
                   icon={Calendar}
                   iconBg="rgba(59,130,246,0.1)"
                   iconColor="var(--fk-info)"
                   trend={`≈ ${fmtBDT(usdToBdt(data?.weekCommission))}`}
                 />
              </Col>
              <Col span={12}>
                 <KpiCard
                   title="TODAY'S CUT"
                   value={fmtUSD(data?.todayCommission)}
                   icon={TrendingUp}
                   iconBg="rgba(16,185,129,0.1)"
                   iconColor="#10b981"
                   trend={`≈ ${fmtBDT(usdToBdt(data?.todayCommission))}`}
                 />
              </Col>
              <Col span={12}>
                 <KpiCard 
                   title="CLIENTS SERVED" 
                   value={data?.todayCustomers || 0} 
                   icon={UserCheck} 
                   iconBg="rgba(99,102,241,0.1)" 
                   iconColor="#6366f1" 
                   trend="+Live"
                 />
              </Col>
           </Row>
        </Col>
      </Row>

      <Row gutter={[20, 20]}>
        {/* Deposits Terminal */}
        <Col span={12}>
          <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ArrowDownLeft size={16} color="#10b981" />
                  <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-main)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Live Deposits Terminal</span>
               </div>
               <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', animation: 'pulse 1.5s infinite' }}></div>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#10b981' }}>LIVE</span>
               </div>
            </div>
            
            <List
              dataSource={data?.recentTransactions || []}
              renderItem={item => {
                const isAssigned = item.status === 'ASSIGNED';
                const p = (item.provider || '').toLowerCase();
                let pColor = '#64748b'; let pName = 'DT';
                if (p.includes('bkash')) { pColor = '#d1005e'; pName = 'bK'; }
                else if (p.includes('nagad')) { pColor = '#f97316'; pName = 'NG'; }
                else if (p.includes('rocket')) { pColor = '#8b5cf6'; pName = 'RK'; }
                
                return (
                <div 
                  style={{ 
                    padding: '10px 20px', 
                    borderBottom: '1px solid var(--fk-border)', 
                    background: isAssigned ? '#fffbeb' : 'transparent',
                    borderLeft: isAssigned ? '3px solid var(--fk-warning)' : '3px solid transparent',
                    transition: 'all 0.2s ease',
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
                          fontWeight: 800, fontSize: 14, border: '1px solid rgba(0,0,0,0.05)' 
                        }}>
                          {pName}
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-main)' }}>{item.customer}</div>
                          <div style={{ fontSize: 10, color: 'var(--fk-text-sub)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <Clock size={10} /> {dayjs(item.time).format('HH:mm:ss')}
                          </div>
                        </div>
                      </Space>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)' }}>{fmtBDT(item.amount)}</div>
                         <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtUSD(bdtToUsd(item.amount))}</div>
                         <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
                           {item.commission > 0 && (
                             <Tooltip title="Your Commission Cut">
                               <div style={{
                                 background: 'rgba(34, 197, 94, 0.08)',
                                 color: 'var(--fk-primary)',
                                 fontSize: 9,
                                 fontWeight: 800,
                                 padding: '2px 6px',
                                 borderRadius: 4,
                                 border: '1px solid rgba(34, 197, 94, 0.1)',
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
                                style={{ height: 22, fontSize: 9, borderRadius: 4, background: '#10b981', border: 'none', fontWeight: 800, paddingInline: 8 }}
                              >
                                FULFILL
                              </Button>
                           ) : (
                              <Tag color={item.status === 'COMPLETED' ? 'success' : 'default'} style={{ margin: 0, borderRadius: 4, fontSize: 9, fontWeight: 800, border: 'none', padding: '2px 6px' }}>
                                {item.status.toUpperCase()}
                              </Tag>
                           )}
                         </div>
                      </div>
                   </div>
                </div>
              )}}
              locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center' }}><Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Deposit terminal idle...</Text></div> }}
            />
            <Button 
              type="text" 
              block 
              style={{ height: 40, fontSize: 11, fontWeight: 800, color: 'var(--fk-text-primary)', background: 'var(--fk-bg)', borderRadius: 0, letterSpacing: '0.5px', borderTop: '1px solid var(--fk-border)' }} 
              onClick={() => navigate('/transactions')}
            >
              ACCESS DEPOSIT LEDGER <ExternalLink size={12} style={{ marginLeft: 8 }} />
            </Button>
          </div>
        </Col>

        {/* Withdrawals Terminal */}
        <Col span={12}>
          <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ArrowUpRight size={16} color="var(--fk-info)" />
                  <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-main)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Live Withdrawals Terminal</span>
               </div>
               <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--fk-info)', animation: 'pulse 1.5s infinite' }}></div>
                  <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-info)' }}>LIVE</span>
               </div>
            </div>
            
            <List
              dataSource={data?.recentWithdrawals || []}
              renderItem={item => {
                const isAssigned = item.status === 'PENDING';
                const p = (item.bankName || '').toLowerCase();
                let pColor = '#64748b'; let pName = 'WD';
                if (p.includes('bkash')) { pColor = '#d1005e'; pName = 'bK'; }
                else if (p.includes('nagad')) { pColor = '#f97316'; pName = 'NG'; }
                else if (p.includes('rocket')) { pColor = '#8b5cf6'; pName = 'RK'; }
                else if (p.includes('brac')) { pColor = '#2563eb'; pName = 'BR'; }
                
                return (
                <div 
                  style={{ 
                    padding: '10px 20px', 
                    borderBottom: '1px solid var(--fk-border)', 
                    background: isAssigned ? '#fffbeb' : 'transparent',
                    borderLeft: isAssigned ? '3px solid var(--fk-warning)' : '3px solid transparent',
                    transition: 'all 0.2s ease',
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
                          fontWeight: 800, fontSize: 14, border: '1px solid rgba(0,0,0,0.05)' 
                        }}>
                          {pName}
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-main)' }}>{item.id?.substring(0, 8).toUpperCase() || item.merchantName}</div>
                          <div style={{ fontSize: 10, color: 'var(--fk-text-sub)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <Clock size={10} /> {dayjs(item.time).format('HH:mm:ss')}
                          </div>
                        </div>
                      </Space>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)' }}>{fmtBDT(item.amount)}</div>
                         <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtUSD(bdtToUsd(item.amount))}</div>
                         <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
                           <Tag color={['COMPLETED', 'APPROVED'].includes(item.status) ? 'success' : (item.status === 'PENDING' ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 4, fontSize: 9, fontWeight: 800, border: 'none', padding: '2px 6px' }}>
                             {item.status?.toUpperCase()}
                           </Tag>
                         </div>
                      </div>
                   </div>
                </div>
              )}}
              locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center' }}><Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Withdrawal terminal idle...</Text></div> }}
            />
            <Button 
              type="text" 
              block 
              style={{ height: 40, fontSize: 11, fontWeight: 800, color: 'var(--fk-text-primary)', background: 'var(--fk-bg)', borderRadius: 0, letterSpacing: '0.5px', borderTop: '1px solid var(--fk-border)' }} 
              onClick={() => navigate('/withdrawals')}
            >
              ACCESS WITHDRAWAL LEDGER <ExternalLink size={12} style={{ marginLeft: 8 }} />
            </Button>
          </div>
        </Col>
      </Row>

      {/* Styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        .terminal-row:hover { background: var(--fk-surface-2) !important; transform: translateX(2px); }
        .fk-kpi-card { transition: all 0.2s ease; cursor: default; }
        .fk-kpi-card:hover { transform: translateY(-4px); box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01); border-color: #cbd5e1 !important; }
        .fk-card { transition: all 0.3s ease; }
        .fk-card:hover { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.03), 0 4px 6px -4px rgba(0, 0, 0, 0.02); }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.5; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}} />
        </>
      )}

      {/* Deposit Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-primary-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Banknote size={18} color="var(--fk-primary)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Provision Liquidity</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>Expand your terminal fulfillment capacity</div>
            </div>
          </div>
        }
        open={isDepositModalOpen}
        onCancel={() => setIsDepositModalOpen(false)}
        onOk={() => depositForm.submit()}
        okText="Initialize Provisioning"
        width={440}
        centered
        okButtonProps={{ style: { background: 'var(--fk-text-main)', border: 'none', height: 40, borderRadius: 8, fontWeight: 700 } }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8, fontWeight: 600 } }}
        forceRender
      >
        <Form form={depositForm} layout="vertical" onFinish={handleDepositSubmit} style={{ marginTop: 20 }}>
          <Form.Item name="amount" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>PROVISION AMOUNT (USD)</span>} rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%', height: 44, borderRadius: 10, fontSize: 16 }} prefix={<span style={{ color: 'var(--fk-text-sub)' }}>$</span>} placeholder="1,000.00" />
          </Form.Item>
          <Form.Item name="paymentMethod" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>SETTLEMENT RAIL</span>} initialValue="CRYPTO_USDT">
            <Select size="large" style={{ height: 44 }} options={[
              { label: 'USDT (TRC-20)', value: 'CRYPTO_USDT' },
              { label: 'USDC (ERC-20)', value: 'CRYPTO_USDC' },
              { label: 'Standard Bank Wire', value: 'BANK_WIRE' }
            ]} />
          </Form.Item>
          <Form.Item name="referenceId" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>PROOFS / HASH REFERENCE</span>} rules={[{ required: true }]}>
            <Input size="large" style={{ height: 44, borderRadius: 10, fontFamily: 'var(--fk-font-mono)' }} placeholder="0x..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Fulfill Swap Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={18} color="#10b981" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Fulfill Atomic Swap</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>Confirm local cash delivery to customer</div>
            </div>
          </div>
        }
        open={isFulfillModalOpen}
        onCancel={() => {
          setIsFulfillModalOpen(false);
          fulfillForm.resetFields();
        }}
        onOk={() => fulfillForm.submit()}
        okText="Confirm Delivery & Settle"
        width={440}
        centered
        okButtonProps={{ style: { background: '#10b981', border: 'none', height: 40, borderRadius: 8, fontWeight: 700 } }}
        cancelButtonProps={{ style: { height: 40, borderRadius: 8, fontWeight: 600 } }}
        forceRender
      >
        <Form form={fulfillForm} layout="vertical" onFinish={handleVerifyTransaction} style={{ marginTop: 20 }}>
          <Form.Item name="provider" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>LOCAL DELIVERY RAIL</span>} initialValue="BKASH">
            <Select size="large" style={{ height: 44 }} options={[
              { label: 'bKash (Agent Out)', value: 'BKASH' },
              { label: 'Nagad (Agent Out)', value: 'NAGAD' },
              { label: 'Rocket (Agent Out)', value: 'ROCKET' },
              { label: 'Physical Cash Pickup', value: 'CASH_PICKUP' }
            ]} />
          </Form.Item>
          <Form.Item name="providerReference" label={<span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-sub)' }}>RECEIPT REFERENCE / TX ID</span>} rules={[{ required: true, message: 'Please enter a valid reference' }]}>
            <Input size="large" style={{ height: 44, borderRadius: 10, fontFamily: 'var(--fk-font-mono)' }} placeholder="e.g. TRC-982312 or Signature Proof" />
          </Form.Item>
          <div style={{ marginTop: 12, padding: '12px 16px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: 8, display: 'flex', gap: 10 }}>
             <Activity size={16} color="var(--fk-warning)" style={{ flexShrink: 0, marginTop: 2 }} />
             <span style={{ fontSize: 11, color: '#d97706', fontWeight: 600 }}>By confirming, digital USD will be instantly transferred from your float to the merchant. This action is irreversible.</span>
          </div>
        </Form>
      </Modal>

      {/* Transaction Detail Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
              <Activity size={18} color="var(--fk-text-main)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Transaction Details</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>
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
          <Button key="close" type="primary" onClick={() => setIsDetailModalOpen(false)} style={{ background: 'var(--fk-text-main)', border: 'none', height: 40, borderRadius: 8, fontWeight: 700, paddingInline: 24 }}>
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
                <div style={{ background: 'var(--fk-surface-2)', borderRadius: 16, padding: 20, border: '1px solid var(--fk-border-light)' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Fulfillment Status</span>
                      <Tag color={(selectedTxn.status === 'COMPLETED' || selectedTxn.state === 'COMPLETED') ? 'success' : (['ASSIGNED', 'PENDING', 'VERIFIED'].includes(selectedTxn.status || selectedTxn.state) ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 800, padding: '4px 10px', border: 'none' }}>
                        {(selectedTxn.status || selectedTxn.state || 'UNKNOWN').toUpperCase()}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--fk-text-primary)', letterSpacing: '-1px' }}>
                            {fmtBDT(selectedTxn.amount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Local Payout Amount (BDT)</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--fk-text-muted)' }}>
                            {fmtUSD(selectedTxn.usdAmount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Principal (USD)</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Merchant Partner</div>
                   <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{selectedTxn.merchantName || 'External Partner'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500, fontFamily: 'var(--fk-font-mono)' }}>M-ID: {selectedTxn.merchantId?.substring(0, 8) || 'N/A'}</div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Customer Account</div>
                   <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{selectedTxn.customer || 'Direct User'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Corridor: {selectedTxn.currency}</div>
                </div>
              </Col>

              <Col span={24}>
                <Divider style={{ margin: '8px 0' }} />
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Exchange Logistics</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Zap size={14} color="var(--fk-warning)" />
                      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>1 USD = {selectedTxn.fxRate || (selectedTxn.usdAmount > 0 ? (selectedTxn.amount / selectedTxn.usdAmount).toFixed(4) : 'N/A')} {selectedTxn.currency}</span>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Earning Yield</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Coins size={14} color="#10b981" />
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#10b981' }}>+{fmtUSD(selectedTxn.commission)}</span>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px dashed var(--fk-border)' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Logistics Proof (External Reference)</div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--fk-text-secondary)', fontFamily: 'var(--fk-font-mono)' }}>
                         {selectedTxn.providerReference || 'NO_PROOF_SUBMITTED'}
                      </div>
                      <Tag style={{ borderRadius: 4, fontSize: 9, fontWeight: 800, background: '#e2e8f0', border: 'none' }}>
                         {selectedTxn.provider?.toUpperCase() || 'DIRECT'}
                      </Tag>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={14} color="#94a3b8" />
                      <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Initiated: {dayjs(selectedTxn.time).format('MMM D, YYYY HH:mm')}</span>
                   </div>
                   {selectedTxn.status === 'COMPLETED' && (
                     <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ShieldCheck size={14} color="#10b981" />
                        <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>Settled Atomic Swap</span>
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
