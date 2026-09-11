import React, { useState, useEffect, useRef } from 'react';
import {
  Table, Tag, Button, Drawer, Space, Typography,
  Input, App, Avatar, Select
} from 'antd';
import {
  Send, MessageCircle, Search, ArrowLeft, ExternalLink, Hash
} from 'lucide-react';
import { getTickets, getTicket, replyTicket, updateTicketStatus } from '../api';
import dayjs from 'dayjs';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import useDebouncedValue from '@fastkesh/shared/useDebouncedValue.js';

const { Title, Text } = Typography;

export default function Support() {
  const { message } = App.useApp();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim());
  const chatEndRef = useRef(null);

  // Server-paged, filtered and searched.
  const { rows, loading, pagination, reload: loadData } =
    useServerTable(getTickets, { pageSize: 10, filters: { status: filter, q } });

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedTicket?.responses]);

  const openTicket = async (ticket) => {
    setDrawerVisible(true);
    try {
      const fullTicket = await getTicket(ticket.id);
      setSelectedTicket(fullTicket);
    } catch {
      message.error("Couldn't load the ticket");
    }
  };

  const handleReply = async () => {
    if (!replyText.trim()) return;
    setSubmitting(true);
    try {
      await replyTicket(selectedTicket.id, replyText);
      const updated = await getTicket(selectedTicket.id);
      setSelectedTicket(updated);
      setReplyText('');
      message.success('Reply sent');
    } catch {
      message.error("Couldn't send your reply");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (status) => {
    try {
      await updateTicketStatus(selectedTicket.id, status);
      setSelectedTicket({ ...selectedTicket, status });
      loadData();
      message.success('Status updated');
    } catch {
      message.error("Couldn't update the status");
    }
  };

  const getStatusTag = (status) => {
    const colors = {
      OPEN: 'blue',
      IN_PROGRESS: 'orange',
      RESOLVED: 'green',
      CLOSED: 'default'
    };
    return <Tag color={colors[status]}>{status.replace('_', ' ')}</Tag>;
  };

  const columns = [
    {
      title: 'Customer',
      dataIndex: 'customerName',
      key: 'customer',
      render: (text, record) => (
        <Space>
          <Avatar src={avatarDataUri(record.customerEmail)} />
          <div>
            <div style={{ fontWeight: 600 }}>{text || 'Anonymous'}</div>
            <div style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{record.customerEmail}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'Subject',
      dataIndex: 'subject',
      key: 'subject',
      render: (text) => <Text strong style={{ color: 'var(--fk-text-primary)' }}>{text.replace('_', ' ')}</Text>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => getStatusTag(status)
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => (
        <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>
          {dayjs(date).format('MMM D, HH:mm')}
        </div>
      )
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Button
          type="primary"
          size="small"
          icon={<MessageCircle size={14} />}
          onClick={() => openTicket(record)}
        >
          Reply
        </Button>
      )
    }
  ];

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Support</h1>
          <Text type="secondary">Manage customer queries and payment issues</Text>
        </div>
        <Space>
          <Select
            defaultValue="ALL"
            style={{ width: 150 }}
            onChange={setFilter}
            options={[
              { value: 'ALL', label: 'All tickets' },
              { value: 'OPEN', label: 'Open' },
              { value: 'IN_PROGRESS', label: 'In progress' },
              { value: 'RESOLVED', label: 'Resolved' },
              { value: 'CLOSED', label: 'Closed' },
            ]}
          />
          <Input allowClear value={search} onChange={(e) => setSearch(e.target.value)}
                 prefix={<Search size={14} style={{ color: 'var(--fk-text-muted)' }} />}
                 placeholder="Customer, subject or reference" style={{ width: 260 }} />
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={rows}
        loading={loading}
        rowKey="id"
        pagination={pagination}
        className="fk-table-premium"
      />

      <Drawer
        title={null}
        placement="right"
        width={600}
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        styles={{ body: { padding: 0, display: 'flex', flexDirection: 'column', height: '100%' } }}
        closable={false}
      >
        {selectedTicket && (
          <>
            {/* Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--fk-border-light)', background: 'var(--fk-surface-2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <Button type="text" icon={<ArrowLeft size={18} />} onClick={() => setDrawerVisible(false)} />
                <Space>
                  <Select
                    value={selectedTicket.status}
                    onChange={handleStatusChange}
                    size="small"
                    style={{ width: 120 }}
                    options={[
                      { value: 'OPEN', label: 'Open' },
                      { value: 'IN_PROGRESS', label: 'In progress' },
                      { value: 'RESOLVED', label: 'Resolved' },
                      { value: 'CLOSED', label: 'Closed' },
                    ]}
                  />
                </Space>
              </div>
              <div style={{ display: 'flex', gap: 16 }}>
                 <Avatar size={48} src={avatarDataUri(selectedTicket.customerEmail)} />
                 <div style={{ flex: 1 }}>
                    <Title level={5} style={{ margin: 0 }}>{selectedTicket.subject.replace('_', ' ')}</Title>
                    <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginTop: 2 }}>
                      {selectedTicket.customerName} ({selectedTicket.customerEmail})
                    </div>
                 </div>
              </div>

              {selectedTicket.transactionId && (
                <div style={{ marginTop: 16, padding: '8px 12px', background: 'var(--fk-surface)', borderRadius: 8, border: '1px solid var(--fk-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Hash size={14} color="var(--fk-text-muted)" />
                      <Text style={{ fontSize: 12, fontWeight: 600 }}>Linked transaction: {selectedTicket.transactionId.substring(0, 8)}…</Text>
                   </div>
                   <Button type="link" size="small" icon={<ExternalLink size={12} />} onClick={() => message.info('Opening the transaction…')}>View</Button>
                </div>
              )}
            </div>

            {/* Chat content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
               {/* Initial message */}
               <div style={{ alignSelf: 'flex-start', maxWidth: '85%' }}>
                  <div style={{ background: 'var(--fk-surface-2)', padding: '12px 16px', borderRadius: '0 12px 12px 12px', color: 'var(--fk-text-primary)', fontSize: 14 }}>
                    {selectedTicket.message}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', marginTop: 4 }}>{dayjs(selectedTicket.createdAt).format('MMM D, HH:mm')}</div>
               </div>

               {selectedTicket.responses.map(res => (
                 <div key={res.id} style={{ alignSelf: res.isFromAdmin ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                    <div style={{
                      background: res.isFromAdmin ? 'var(--fk-primary)' : 'var(--fk-surface-2)',
                      color: res.isFromAdmin ? 'var(--fk-on-primary)' : 'var(--fk-text-primary)',
                      padding: '12px 16px',
                      borderRadius: res.isFromAdmin ? '12px 12px 0 12px' : '0 12px 12px 12px',
                      fontSize: 14
                    }}>
                      {res.message}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', marginTop: 4, textAlign: res.isFromAdmin ? 'right' : 'left' }}>
                      {res.isFromAdmin ? 'You' : res.senderName} • {dayjs(res.createdAt).format('MMM D, HH:mm')}
                    </div>
                 </div>
               ))}
               <div ref={chatEndRef} />
            </div>

            {/* Footer / reply area */}
            <div style={{ padding: '20px 24px', borderTop: '1px solid var(--fk-border-light)', background: 'var(--fk-surface)' }}>
               <Input.TextArea
                  rows={3}
                  placeholder="Write a reply…"
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  style={{ borderRadius: 8, marginBottom: 12 }}
               />
               <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                 <Button
                    type="primary"
                    icon={<Send size={16} />}
                    disabled={!replyText.trim()}
                    loading={submitting}
                    onClick={handleReply}
                    style={{ borderRadius: 8, height: 40, padding: '0 24px' }}
                 >
                    Send
                 </Button>
               </div>
            </div>
          </>
        )}
      </Drawer>

      <style dangerouslySetInnerHTML={{ __html: `
        .ant-table-row:hover { background: var(--fk-surface-2) !important; }
      `}} />
    </div>
  );
}
