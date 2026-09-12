import React, { useState } from 'react';
import { Typography, Space, Row, Col, Table, Tag, Select, Tooltip } from 'antd';
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  ShieldAlert,
  History as HistoryIcon,
} from 'lucide-react';
import { getDisputes } from '../api';
import KpiCard from '@fastkesh/shared/KpiCard.jsx';
import useServerTable, { countOf } from '@fastkesh/shared/useServerTable.js';
import dayjs from 'dayjs';

const STATUSES = ['ALL', 'PENDING', 'INVESTIGATING', 'RESOLVED', 'REFUNDED', 'REJECTED'];

const { Text } = Typography;

export default function Disputes() {
  const [status, setStatus] = useState('ALL');
  const { rows, summary, loading, pagination } =
    useServerTable(getDisputes, { pageSize: 10, filters: { status } });

  const columns = [
    {
      title: 'Dispute ID',
      dataIndex: 'id',
      key: 'id',
      render: (id) => <Text style={{ fontFamily: 'var(--fk-font-mono)', color: 'var(--fk-text-secondary)', fontSize: 11, fontWeight: 600 }}>{id.substring(0, 8).toUpperCase()}</Text>
    },
    {
      title: 'Transaction ref',
      dataIndex: 'transactionExternalId',
      key: 'transactionExternalId',
      render: (ref) => <span style={{ color: 'var(--fk-text-primary)', fontWeight: 600, fontSize: 13, fontFamily: 'var(--fk-font-mono)' }}>{ref}</span>
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      key: 'reason',
      render: (text) => <Text ellipsis style={{ maxWidth: 220, color: 'var(--fk-text-primary)', fontSize: 13, fontWeight: 500 }}>{text}</Text>
    },
    {
      title: 'Raised',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <Text style={{ color: 'var(--fk-text-muted)', fontSize: 12, fontWeight: 600 }}>{dayjs(date).format('MMM DD, HH:mm')}</Text>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const config = {
          PENDING: { color: 'warning', icon: <Clock size={12} />, label: 'Pending review' },
          INVESTIGATING: { color: 'processing', icon: <Search size={12} />, label: 'Investigating' },
          RESOLVED: { color: 'success', icon: <CheckCircle2 size={12} />, label: 'Resolved' },
          REFUNDED: { color: 'purple', icon: <AlertCircle size={12} />, label: 'Refunded' },
          REJECTED: { color: 'error', icon: <XCircle size={12} />, label: 'Rejected' },
        };
        const { color, icon, label } = config[status] || config.PENDING;
        return (
          <Tag color={color} style={{ borderRadius: 6, fontWeight: 600, fontSize: 11, border: 'none', padding: '2px 8px' }}>
            <Space size={6}>{icon} {label}</Space>
          </Tag>
        );
      }
    },
    {
      title: 'Resolution',
      dataIndex: 'adminNotes',
      key: 'adminNotes',
      align: 'right',
      render: (text) => text ? <Tooltip title={text}><Text type="secondary" ellipsis style={{ maxWidth: 180, fontSize: 12, fontWeight: 500 }}>{text}</Text></Tooltip> : <span style={{ color: 'var(--fk-text-muted)' }}>—</span>
    }
  ];

  // Counts cover every dispute, from the server summary.
  const activeCount = countOf(summary, 'PENDING') + countOf(summary, 'INVESTIGATING');
  const resolvedCount = countOf(summary, 'RESOLVED') + countOf(summary, 'REFUNDED');

  return (
    <div className="fade-in" style={{ paddingBottom: 40 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Disputes</h1>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Payment disputes you've raised and their outcomes.</div>
        </div>
      </div>

      <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <KpiCard title="Open" value={activeCount} icon={ShieldAlert} iconBg="var(--fk-warning-soft)" iconColor="var(--fk-warning)" subValue="awaiting review" />
        </Col>
        <Col xs={24} sm={8}>
          <KpiCard title="Resolved" value={resolvedCount} icon={CheckCircle2} iconBg="var(--fk-success-soft)" iconColor="var(--fk-success)" />
        </Col>
        <Col xs={24} sm={8}>
          <KpiCard title="Total" value={summary?.total || 0} icon={HistoryIcon} iconBg="var(--fk-info-soft)" iconColor="var(--fk-info)" />
        </Col>
      </Row>

      <div className="fk-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--fk-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--fk-bg)' }}>
           <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>All disputes</span>
           <Select size="small" value={status} onChange={setStatus} style={{ width: 170 }}
                   options={STATUSES.map((v) => ({ value: v, label: v === 'ALL' ? 'All statuses' : v }))} />
        </div>
        <Table
          columns={columns}
          dataSource={rows}
          loading={loading}
          rowKey="id"
          pagination={{ ...pagination, position: ['bottomRight'] }}
          className="fk-table-refined"
          size="middle"
        />
      </div>
    </div>
  );
}
