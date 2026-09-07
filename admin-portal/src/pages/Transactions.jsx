import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, Space, Typography, Input, Row, Col, Dropdown, App } from 'antd';
import { Download, Filter, ArrowUpRight, MoreHorizontal, Activity, CheckCircle, Clock } from 'lucide-react';
import { KpiCard, StatusBadge, MonoId } from '../components/FKComponents';
import { fmtBDT, fmtUSD, bdtToUsd } from '@fastkesh/shared/utils.js';
import { getTransactions, verifyTransaction, completeTransaction } from '../api';
import dayjs from 'dayjs';

const { Text } = Typography;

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
      message.error("Couldn't load transactions");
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
      render: (id) => <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)', fontWeight: 500 }}>{id?.substring(0, 8)}…</Text>,
    },
    {
      title: 'Amount (USD)',
      dataIndex: 'usdAmount',
      render: (amt) => (
        <div style={{ fontWeight: 700, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>
           {fmtUSD(amt)}
        </div>
      ),
    },
    {
      title: 'Local amount',
      dataIndex: 'localAmount',
      render: (amt) => (
        <div style={{ fontWeight: 600, color: 'var(--fk-text-muted)', fontVariantNumeric: 'tabular-nums' }}>
           {fmtBDT(amt)}
        </div>
      ),
    },
    {
      title: 'Fee rate',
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
      render: (cur) => <Tag style={{ fontWeight: 600, border: 'none', background: 'var(--fk-surface-2)' }}>{cur}</Tag>,
    },
    {
      title: 'Method',
      dataIndex: 'provider',
      render: (method) => (
        <Tag style={{
          background: method?.toLowerCase() === 'bkash' ? '#d1005e' : 'var(--fk-info)',
          color: '#fff',
          border: 'none',
          borderRadius: 6,
          fontWeight: 600,
          padding: '2px 8px'
        }}>
          {method || 'bkash'}
        </Tag>
      ),
    },
    {
      title: 'Bank txn ID',
      dataIndex: 'providerReference',
      render: (id) => <Text style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12, fontWeight: 600 }}>{id || '-'}</Text>,
    },
    {
      title: 'Customer',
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
            label: 'Verify',
            icon: <CheckCircle size={14} />,
            onClick: async () => {
              try {
                await verifyTransaction(record.id);
                message.success('Transaction verified');
                load();
              } catch (e) {
                message.error(e.message);
              }
            }
          },
          (record.state !== 'COMPLETED' && record.state !== 'EXPIRED') && {
            key: 'complete',
            label: 'Force complete',
            icon: <Activity size={14} />,
            onClick: async () => {
              try {
                await completeTransaction(record.id);
                message.success('Transaction completed');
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
             Dashboard <span style={{ opacity: 0.5 }}>/</span> Transactions
          </div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Transactions</h1>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Every customer payment settled to a merchant.</Text>
        </div>
        <Space>
           <Button icon={<Download size={14} />} style={{ borderRadius: 8, fontWeight: 600 }}>Export</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Total volume"
            value={fmtUSD(bdtToUsd(totalVolume))}
            icon={ArrowUpRight}
            iconBg="var(--fk-success-soft)"
            iconColor="var(--fk-success)"
            subValue={`≈ ${fmtBDT(totalVolume)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Pending"
            value={fmtUSD(bdtToUsd(pendingVolume))}
            icon={Clock}
            iconBg="var(--fk-warning-soft)"
            iconColor="var(--fk-warning)"
            subValue={`≈ ${fmtBDT(pendingVolume)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}><KpiCard title="Success rate" value={`${successRate}%`} icon={CheckCircle} iconBg="var(--fk-info-soft)" iconColor="var(--fk-info)" /></Col>
        <Col xs={24} sm={12} lg={6}><KpiCard title="Total" value={data.length} icon={Activity} iconBg="var(--fk-surface-2)" iconColor="var(--fk-text-secondary)" /></Col>
      </Row>

      <div className="fk-card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <Space size="middle" wrap>
            <Input
              placeholder="Transaction ID"
              style={{ width: 200, borderRadius: 8 }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Input placeholder="Merchant ID" style={{ width: 200, borderRadius: 8 }} />
            <Input placeholder="Bank transaction ID" style={{ width: 200, borderRadius: 8 }} />
            <Input placeholder="Customer number" style={{ width: 200, borderRadius: 8 }} />
          </Space>
          <Space>
            <Button type="primary" style={{ borderRadius: 8, fontWeight: 600 }}>Apply</Button>
            <Button type="text" style={{ fontWeight: 600 }}>Reset</Button>
          </Space>
        </div>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Space>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }} icon={<Filter size={10} />}>Payment method</Button>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }}>Status</Button>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }}>Date</Button>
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
