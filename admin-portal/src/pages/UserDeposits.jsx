import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, Space, Typography, Input, Row, Col, Badge, App } from 'antd';
import { Search, Download, RefreshCw, Filter, FileSpreadsheet, ArrowDownToLine, MoreHorizontal } from 'lucide-react';
import { KpiCard, StatusBadge, MonoId } from '../components/FKComponents';
import { getUserDeposits } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

export default function UserDeposits() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await getUserDeposits();
      setData(Array.isArray(res) ? res : []);
    } catch {
      message.error('Failed to sync deposit ledger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredData = data.filter(d => 
    d.externalId?.toLowerCase().includes(search.toLowerCase()) || 
    d.customerNumber?.toLowerCase().includes(search.toLowerCase()) ||
    d.bankTransactionId?.toLowerCase().includes(search.toLowerCase())
  );

  const totalCollected = data.reduce((acc, curr) => acc + (curr.status === 'COMPLETED' ? curr.amount : 0), 0);
  const totalFees = data.reduce((acc, curr) => acc + (curr.status === 'COMPLETED' ? (curr.feeAmount || 0) : 0), 0);

  const columns = [
    {
      title: 'ID',
      dataIndex: 'externalId',
      render: (id) => <MonoId>{id}</MonoId>,
    },
    {
      title: 'Merchant ID',
      dataIndex: 'merchantId',
      render: (id) => <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)', fontWeight: 500 }}>{id?.substring(0, 8)}...</Text>,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      render: (amt) => (
        <div>
           <div style={{ fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtBDT(amt)}</div>
           <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtUSD(bdtToUsd(amt))}</div>
        </div>
      ),
    },
    {
      title: 'Fee Rate',
      dataIndex: 'feeRate',
      render: (rate) => <Text style={{ fontSize: 12 }}>{rate}%</Text>,
    },
    {
      title: 'Fee',
      dataIndex: 'feeAmount',
      render: (fee) => (
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600 }}>{fmtBDT(fee)}</div>
          <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtUSD(bdtToUsd(fee))}</div>
        </div>
      ),
    },
    {
      title: 'Currency',
      dataIndex: 'currency',
      render: (cur) => <Tag style={{ fontWeight: 700, border: 'none', background: '#f1f5f9' }}>{cur}</Tag>,
    },
    {
      title: 'Payment Method',
      dataIndex: 'paymentMethod',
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
      dataIndex: 'bankTransactionId',
      render: (id) => <Text style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12, fontWeight: 600 }}>{id || '-'}</Text>,
    },
    {
      title: 'Customer Number',
      dataIndex: 'customerNumber',
      render: (num) => <Text style={{ fontSize: 12, color: 'var(--fk-text-primary)' }}>{num}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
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
      render: () => <Button type="text" icon={<MoreHorizontal size={16} />} />,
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
        </div>
        <Space>
           <Button icon={<Download size={14} />} style={{ borderRadius: 6, fontWeight: 600 }}>Download XLSX</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Total Deposits</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#00b853' }}>{fmtBDT(totalCollected)}</span>
                <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(totalCollected))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(0,184,83,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ArrowDownToLine size={20} color="#00b853" />
            </div>
          </div>
        </Col>
        <Col span={8}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Platform Revenue (Fees)</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtBDT(totalFees)}</span>
                <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(totalFees))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileSpreadsheet size={20} color="#64748b" />
            </div>
          </div>
        </Col>
        <Col span={8}>
          <KpiCard title="Active Users" value={data.length} icon={Search} iconBg="#eff6ff" iconColor="#3b82f6" />
        </Col>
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
            <Button type="primary" style={{ background: '#3b82f6', borderRadius: 4, fontWeight: 600 }}>Apply</Button>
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
