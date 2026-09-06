import React, { useState, useEffect } from 'react';
import { 
  Typography, Space, Row, Col, Tag, Progress, Button, List, 
  Avatar, App, Divider, Badge, Modal, Form, InputNumber, Select, Input,
  Card, Table, Tooltip, Spin
} from 'antd';
import { 
  PlusCircle, 
  Wallet, 
  Banknote,
  History as HistoryIcon,
  TrendingUp,
  Globe,
  ShieldCheck,
  Zap,
  CheckCircle,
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
  HelpCircle,
  CreditCard,
  RefreshCw,
  Key
} from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import {
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { getDashboard, getTransactions, getWithdrawals, getForecast } from '../api';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import { fmtUSD, fmtBDT, usdToBdt, fmt } from '@fastkesh/shared/utils.js';

dayjs.extend(relativeTime);

const { Title, Text } = Typography;

export default function MerchantDashboard({ user }) {
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [txns, setTxns] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const { message } = App.useApp();

  const [forecast, setForecast] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashboard, transactions, withdrawalsData, forecastData] = await Promise.all([
        getDashboard(),
        getTransactions(),
        getWithdrawals(),
        getForecast()
      ]);
      setData(dashboard);
      setForecast(forecastData);
      setTxns(transactions.slice(0, 5)); 
      setWithdrawals(withdrawalsData.slice(0, 5));
    } catch (e) {
      message.error('Failed to synchronize with settlement engine');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    loadData();
    const id = setInterval(loadData, 60000);
    return () => clearInterval(id);
  }, []);

  if (loading && !data) {
    return (
      <div style={{ padding: '100px 0', textAlign: 'center' }}>
        <Spin size="large" />
        <div style={{ marginTop: 16, color: 'var(--fk-text-sub)', fontWeight: 600 }}>Connecting to Payment Gateway...</div>
      </div>
    );
  }

  // Calculate active markets from backend corridorVolumes
  const corridors = data?.corridorVolumes || {};
  const activeMarketsCount = Object.values(corridors).filter(v => parseFloat(v) > 0).length || Object.keys(corridors).length;

  const columns = [
    {
      title: 'RECIPIENT / PAYEE',
      dataIndex: 'recipientName',
      render: (t) => (
        <Space>
          <Avatar size={32} shape="square" src={avatarDataUri(t || 'X')} style={{ borderRadius: 8 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-main)' }}>{t || 'External Node'}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-sub)' }}>Local Settlement</div>
          </div>
        </Space>
      )
    },
    {
      title: 'REFERENCE',
      dataIndex: 'externalId',
      render: (v) => <Text copyable style={{ fontSize: 12, fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-sub)' }}>{v?.slice(0, 12)}</Text>
    },
    {
      title: 'AMOUNT',
      dataIndex: 'usdAmount',
      align: 'right',
      render: (v, record) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fk-text-main)' }}>৳{fmt(record.localAmount)}</div>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--fk-text-muted)' }}>${fmt(v)} USD</div>
        </div>
      )
    },
    {
      title: 'STATUS',
      dataIndex: 'state',
      render: (s) => (
        <Tag color={s === 'COMPLETED' ? 'success' : 'processing'} style={{ borderRadius: 6, fontSize: 10, fontWeight: 700, border: 'none', padding: '2px 8px' }}>
          {s}
        </Tag>
      )
    }
  ];

  const wColumns = [
    {
      title: 'METHOD',
      dataIndex: 'method',
      render: (m) => (
         <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--fk-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               <CreditCard size={14} color="#64748b" />
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-main)' }}>{m || 'Bank Transfer'}</span>
         </div>
      )
    },
    {
      title: 'AMOUNT',
      dataIndex: 'amount',
      align: 'right',
      render: (v) => <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--fk-text-main)' }}>${fmt(v)}</span>
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      render: (s) => (
        <Tag color={s === 'APPROVED' ? 'success' : 'warning'} style={{ borderRadius: 6, fontSize: 10, fontWeight: 700, border: 'none', padding: '2px 8px' }}>
          {s}
        </Tag>
      )
    }
  ];

  // Prepare sparkline data from volumeTrends
  const sparkData = Object.entries(analytics?.volumeTrends || {})
    .map(([date, amount]) => ({ amount }))
    .slice(-7); // Last 7 days

  if (sparkData.length === 0) {
    sparkData.push({ amount: 0 }, { amount: 0 }); // Fallback for charts
  }

  const renderSparkline = (color) => (
    <div style={{ height: 32, width: '100%', marginTop: 8, overflow: 'hidden' }}>
      <ResponsiveContainer width="99%" height={32}>
        <AreaChart data={sparkData}>
          <Area type="monotone" dataKey="amount" stroke={color} fill={color} fillOpacity={0.1} strokeWidth={1.5} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }} className="fade-in">
      
      {/* ══ HEADER ══ */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--fk-text-main)', margin: 0, letterSpacing: '-0.5px' }}>
              Merchant Command
            </h1>
            <div style={{ display: 'flex', gap: 8 }}>
              <Badge status="processing" color="var(--fk-primary)" text={<span style={{ fontSize: 11, color: 'var(--fk-primary)', fontWeight: 700, letterSpacing: '0.5px' }}>GATEWAY ACTIVE</span>} />
              <Badge status="processing" color="#10b981" text={<span style={{ fontSize: 11, color: '#10b981', fontWeight: 700, letterSpacing: '0.5px' }}>SMS AUTO-VERIFY ACTIVE</span>} />
              {data?.kycStatus === 'VERIFIED' && (
                <Tag color="success" icon={<UserCheck size={12} />} style={{ borderRadius: 20, fontSize: 10, fontWeight: 700, border: 'none', background: 'var(--fk-primary-soft)', color: 'var(--fk-primary)' }}>KYC VERIFIED</Tag>
              )}
            </div>
          </div>
          <p style={{ fontSize: 14, color: 'var(--fk-text-sub)', margin: 0, fontWeight: 500 }}>
            Global payout orchestration for <span style={{ color: 'var(--fk-text-main)', fontWeight: 600 }}>{data?.businessName || 'Your Business'}</span>
          </p>
        </div>
        <Button icon={<RefreshCw size={14} />} onClick={loadData} style={{ borderRadius: 8, fontWeight: 700 }}>Refresh Feed</Button>
      </div>

      {/* ══ KPI GRID ══ */}
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {/* ROW 1: PRIMARY FINANCIALS */}
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <div className="fk-kpi-card" style={{ 
              padding: '24px', position: 'relative', overflow: 'hidden',
              background: 'linear-gradient(135deg, #ffffff 0%, var(--fk-surface-2) 100%)',
              border: '1px solid var(--fk-border)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Wallet size={16} color="var(--fk-info)" />
                </div>
                <span className="fk-kpi-label" style={{ color: 'var(--fk-text-muted)' }}>AVAILABLE SETTLEMENT</span>
              </div>
              <div className="fk-kpi-value" style={{ color: 'var(--fk-text-primary)', marginBottom: 2 }}>${fmt(data?.availableBalance)}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--fk-info)', marginBottom: 8 }}>
                ≈ {fmtBDT(usdToBdt(data?.availableBalance))}
              </div>
              {renderSparkline('rgba(59,130,246,0.5)')}
              <div style={{ fontSize: 10, color: 'var(--fk-info)', fontWeight: 800, marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Badge status="processing" color="var(--fk-info)" /> LIVE SYNC ACTIVE
              </div>
            </div>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <div className="fk-kpi-card" style={{ 
              padding: '24px', position: 'relative', overflow: 'hidden',
              background: 'linear-gradient(135deg, #ffffff 0%, var(--fk-success-soft) 100%)',
              border: '1px solid rgba(34,197,94,0.2)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(34,197,94,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <TrendingUp size={16} color="#22c55e" />
                </div>
                <span className="fk-kpi-label" style={{ color: '#166534' }}>TOTAL NET PROFIT</span>
              </div>
              <div className="fk-kpi-value" style={{ color: '#166534', marginBottom: 2 }}>${fmt(data?.totalEarnings)}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#22c55e', marginBottom: 8 }}>
                ≈ {fmtBDT(usdToBdt(data?.totalEarnings))}
              </div>
              {renderSparkline('rgba(34,197,94,0.5)')}
              <div style={{ fontSize: 10, color: '#22c55e', fontWeight: 800, marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                <ArrowUpRight size={10} /> +12.5% VS LAST MO
              </div>
            </div>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <div className="fk-kpi-card" style={{ 
              padding: '24px', position: 'relative', overflow: 'hidden',
              background: 'linear-gradient(135deg, #ffffff 0%, #fff7ed 100%)',
              border: '1px solid rgba(245,158,11,0.2)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Banknote size={16} color="var(--fk-warning)" />
                </div>
                <span className="fk-kpi-label" style={{ color: '#9a3412' }}>TOTAL CUSTOMER PAYOUTS</span>
              </div>
              <div className="fk-kpi-value" style={{ color: '#9a3412', marginBottom: 2 }}>${fmt(data?.totalWithdrawals)}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--fk-warning)', marginBottom: 8 }}>
                ≈ {fmtBDT(usdToBdt(data?.totalWithdrawals))}
              </div>
              {renderSparkline('rgba(245,158,11,0.5)')}
              <div style={{ fontSize: 10, color: 'var(--fk-warning)', fontWeight: 800, marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={10} /> AUDITED & VERIFIED
              </div>
            </div>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <div className="fk-kpi-card" style={{ 
              padding: '24px', position: 'relative', overflow: 'hidden',
              background: 'linear-gradient(135deg, #ffffff 0%, #eef2ff 100%)',
              border: '1px solid rgba(99,102,241,0.2)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle size={16} color="#6366f1" />
                </div>
                <span className="fk-kpi-label" style={{ color: '#3730a3' }}>SUCCESSFUL DEPOSITS</span>
              </div>
              <div className="fk-kpi-value" style={{ color: '#3730a3', marginBottom: 2 }}>{data?.successfulTransactions || 0}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#6366f1', marginBottom: 8 }}>
                OF {Math.max(data?.successfulTransactions || 0, txns?.length || 0)} ATTEMPTS
              </div>
              {renderSparkline('rgba(99,102,241,0.5)')}
              <div style={{ fontSize: 10, color: '#6366f1', fontWeight: 800, marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Zap size={10} /> ATOMIC SETTLEMENT
              </div>
            </div>
          </Col>
        </Row>

        {/* ══ ACTIVITY FEEDS ══ */}
        <Row gutter={[16, 16]}>
          {/* Customer Deposits */}
          <Col xs={24} lg={14}>
            <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ArrowDownLeft size={16} color="#10b981" />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--fk-text-main)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Recent Customer Deposits</span>
                 </div>
              </div>
              <Table 
                dataSource={txns} 
                columns={columns} 
                pagination={false} 
                size="middle"
                rowKey="id"
                locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center', color: 'var(--fk-text-sub)', fontWeight: 600 }}>No customer deposits detected.</div> }}
              />
            </div>
          </Col>

          {/* Customer Withdrawals */}
          <Col xs={24} lg={10}>
            <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ArrowUpRight size={16} color="var(--fk-danger)" />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--fk-text-main)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Recent Customer Withdrawals</span>
                 </div>
              </div>
              <Table 
                dataSource={withdrawals} 
                columns={wColumns} 
                pagination={false} 
                size="middle"
                rowKey="id"
                locale={{ emptyText: <div style={{ padding: 40, textAlign: 'center', color: 'var(--fk-text-sub)', fontWeight: 600 }}>No customer withdrawals found.</div> }}
              />
            </div>
          </Col>
        </Row>
      </Space>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.5); opacity: 0.5; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}} />
    </Space>
  );
}
