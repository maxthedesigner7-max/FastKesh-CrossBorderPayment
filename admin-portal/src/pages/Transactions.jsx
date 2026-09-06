import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, Space, Typography, Input, Row, Col, Dropdown, Menu, App } from 'antd';
import { Search, Download, RefreshCw, Filter, FileSpreadsheet, ArrowUpRight, MoreHorizontal, Activity, CheckCircle, Clock } from 'lucide-react';
import { KpiCard, StatusBadge, MonoId } from '../components/FKComponents';
import { fmtBDT, fmtUSD, bdtToUsd, FK_FX_RATE, fmt } from '@fastkesh/shared/utils.js';
import { getTransactions, verifyTransaction, completeTransaction } from '../api';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

export default function Transactions() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await getTransactions();
      setData(Array.isArray(res) ? res : []);
    } catch {
      message.error('Failed to sync transaction ledger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredData = data.filter(d => 
    d.externalId?.toLowerCase().includes(search.toLowerCase()) || 
    d.beneficiaryNumber?.toLowerCase().includes(search.toLowerCase()) ||
    d.providerReference?.toLowerCase().includes(search.toLowerCase())
  );

  const totalVolume = data.reduce((acc, curr) => acc + (curr.state === 'COMPLETED' ? (parseFloat(curr.localAmount) || 0) : 0), 0);
  const pendingVolume = data.reduce((acc, curr) => acc + ((curr.state === 'ASSIGNED' || curr.state === 'VERIFIED') ? (parseFloat(curr.localAmount) || 0) : 0), 0);
  const successRate = data.length ? ((data.filter(d => d.state === 'COMPLETED').length / data.length) * 100).toFixed(1) : 0;

  const columns = [
    {
      title: 'ID',
      dataIndex: 'externalId',
      render: (id) => <MonoId>{id?.toUpperCase()}</MonoId>,
    },
    {
      title: 'Merchant ID',
      dataIndex: 'merchantId',
      render: (id) => <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)', fontWeight: 500 }}>{id?.substring(0, 8)}...</Text>,
    },
    {
      title: 'Local Amount',
      dataIndex: 'localAmount',
      render: (amt) => (
        <div style={{ fontWeight: 700, color: 'var(--fk-text-primary)' }}>
           {fmtBDT(amt)}
        </div>
      ),
    },
    {
      title: 'Settlement (USD)',
      dataIndex: 'usdAmount',
      render: (amt) => (
        <div style={{ fontWeight: 600, color: 'var(--fk-text-muted)' }}>
           {fmtUSD(amt)}
        </div>
      ),
    },
    {
      title: 'Fee Rate',
      render: () => <Text style={{ fontSize: 12 }}>0.5%</Text>, // FastKesh standard margin
    },
    {
      title: 'Fee',
      render: (_, r) => (
        <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>
          {r.targetCurrency === 'BDT' ? fmtBDT(parseFloat(r.localAmount) * 0.005) : fmtUSD(parseFloat(r.localAmount) * 0.005)}
        </div>
      ),
    },
    {
      title: 'Currency',
      dataIndex: 'targetCurrency',
      render: (cur) => <Tag style={{ fontWeight: 700, border: 'none', background: 'var(--fk-surface-2)' }}>{cur}</Tag>,
    },
    {
      title: 'Payment Method',
      dataIndex: 'provider',
      render: (method) => (
        <Tag style={{ 
          background: method?.toLowerCase() === 'bkash' ? '#d1005e' : '#6366f1', 
          color: '#fff', 
          border: 'none', 
          borderRadius: 4, 
          fontWeight: 700,
          padding: '2px 8px'
        }}>
          {method || 'bkash'}
        </Tag>
      ),
    },
    {
      title: 'Bank Transaction ID',
      dataIndex: 'providerReference',
      render: (id) => <Text style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12, fontWeight: 600 }}>{id || '-'}</Text>,
    },
    {
      title: 'Customer Number',
      dataIndex: 'beneficiaryNumber',
      render: (num) => <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)' }}>{num}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'state',
      render: (s) => <StatusBadge status={s} />,
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      render: (t) => <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{dayjs(t).format('DD/MM/YYYY HH:mm')}</Text>,
    },
    {
      title: 'Actions',
      align: 'right',
      render: (_, record) => {
        const menuItems = [
          (record.state === 'ASSIGNED' || record.state === 'EXPIRED') && {
            key: 'verify',
            label: 'Manually Verify',
            icon: <CheckCircle size={14} />,
            onClick: async () => {
              try {
                await verifyTransaction(record.id);
                message.success('Transaction verified (Override)');
                load();
              } catch (e) {
                message.error(e.message);
              }
            }
          },
          (record.state !== 'COMPLETED' && record.state !== 'EXPIRED') && {
            key: 'complete',
            label: 'Force Complete',
            icon: <Activity size={14} />,
            onClick: async () => {
              try {
                await completeTransaction(record.id);
                message.success('Transaction completed and funds swapped');
                load();
              } catch (e) {
                message.error(e.message);
              }
            }
          }
        ].filter(Boolean);

        return (
          <Dropdown menu={{ items: menuItems }} trigger={['click']}>
            <Button type="text" icon={<MoreHorizontal size={16} />} />
          </Dropdown>
        );
      },
    },
  ];

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
             Dashboard <span style={{ opacity: 0.5 }}>/</span> Deposits
          </div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 20 }}>Deposit Ledger</Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Complete audit trail of all customer payments and deposits to merchants.</Text>
        </div>
        <Space>
           <Button icon={<Download size={14} />} style={{ borderRadius: 6, fontWeight: 600 }}>Download XLSX</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Total Deposits</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtBDT(totalVolume)}</span>
                <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(totalVolume))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ArrowUpRight size={20} color="#10b981" />
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Pending Volume</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtBDT(pendingVolume)}</span>
                <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(pendingVolume))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={20} color="var(--fk-warning)" />
            </div>
          </div>
        </Col>
        <Col span={6}><KpiCard title="Success Rate" value={`${successRate}%`} icon={CheckCircle} iconBg="#eff6ff" iconColor="var(--fk-info)" /></Col>
        <Col span={6}><KpiCard title="Total Count" value={data.length} icon={Activity} iconBg="var(--fk-surface-2)" iconColor="#64748b" /></Col>
      </Row>

      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space size="middle">
            <Input 
              placeholder="Transaction ID" 
              style={{ width: 200, borderRadius: 6 }} 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Input placeholder="Merchant ID" style={{ width: 200, borderRadius: 6 }} />
            <Input placeholder="Bank Transaction ID" style={{ width: 200, borderRadius: 6 }} />
            <Input placeholder="Customer Number" style={{ width: 200, borderRadius: 6 }} />
          </Space>
          <Space>
            <Button type="primary" style={{ background: 'var(--fk-info)', borderRadius: 4, fontWeight: 600 }}>Apply</Button>
            <Button type="text" style={{ fontWeight: 600 }}>Reset</Button>
          </Space>
        </div>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Space>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px' }} icon={<Filter size={10} />}>Payment Method</Button>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px' }}>Status</Button>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px' }}>Date</Button>
              <Button type="link" size="small" style={{ fontSize: 12 }}>More filters</Button>
           </Space>
        </div>
        <Table 
          columns={columns} 
          dataSource={filteredData} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 12 }}
          size="small"
          scroll={{ x: 'max-content' }}
        />
      </div>
    </div>
  );
}
