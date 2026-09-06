import React, { useState, useEffect, useRef } from 'react';
import { 
  Table, Tag, Button, Drawer, Space, Typography, 
  Input, App, Badge, Avatar, List, Select, Tooltip 
} from 'antd';
import { 
  LifeBuoy, Mail, User, Clock, Send, 
  MessageCircle, CheckCircle2, AlertCircle, Search, 
  Filter, MoreHorizontal, ArrowLeft, ExternalLink,
  Smartphone, Hash
} from 'lucide-react';
import { getTickets, getTicket, replyTicket, updateTicketStatus } from '../api';
import dayjs from 'dayjs';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';

const { Title, Text, Paragraph } = Typography;

export default function Support() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const chatEndRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const tickets = await getTickets();
      setData(tickets);
    } catch (err) {
      message.error('Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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
    } catch (err) {
      message.error('Failed to load ticket details');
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
      message.success('Response sent to customer');
    } catch (err) {
      message.error('Failed to send response');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (status) => {
    try {
      await updateTicketStatus(selectedTicket.id, status);
      setSelectedTicket({ ...selectedTicket, status });
      loadData();
      message.success('Ticket status updated');
    } catch (err) {
      message.error('Failed to update status');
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
          View & Reply
        </Button>
      )
    }
  ];

  const filteredData = filter === 'ALL' ? data : data.filter(t => t.status === filter);

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <Title level={4} style={{ margin: 0, fontWeight: 800 }}>Support Center</Title>
          <Text type="secondary">Manage end-customer queries and payment issues</Text>
        </div>
        <Space>
          <Select 
            defaultValue="ALL" 
            style={{ width: 150 }} 
            onChange={setFilter}
            options={[
              { value: 'ALL', label: 'All Tickets' },
              { value: 'OPEN', label: 'Open' },
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'RESOLVED', label: 'Resolved' },
              { value: 'CLOSED', label: 'Closed' },
            ]}
          />
          <Button icon={<Search size={16} />} />
        </Space>
      </div>

      <Table 
        columns={columns} 
        dataSource={filteredData} 
        loading={loading}
        rowKey="id"
        pagination={{ pageSize: 10 }}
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
                      { value: 'IN_PROGRESS', label: 'In Progress' },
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
                <div style={{ marginTop: 16, padding: '8px 12px', background: '#fff', borderRadius: 8, border: '1px solid var(--fk-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Hash size={14} color="#94a3b8" />
                      <Text style={{ fontSize: 12, fontWeight: 600 }}>Linked Transaction: {selectedTicket.transactionId.substring(0, 8)}...</Text>
                   </div>
                   <Button type="link" size="small" icon={<ExternalLink size={12} />} onClick={() => message.info('Navigating to transaction...')}>View</Button>
                </div>
              )}
            </div>

            {/* Chat Content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
               {/* Initial Message */}
               <div style={{ alignSelf: 'flex-start', maxWidth: '85%' }}>
                  <div style={{ background: 'var(--fk-surface-2)', padding: '12px 16px', borderRadius: '0 12px 12px 12px', color: 'var(--fk-text-primary)', fontSize: 14 }}>
                    {selectedTicket.message}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', marginTop: 4 }}>{dayjs(selectedTicket.createdAt).format('MMM D, HH:mm')}</div>
               </div>

               {selectedTicket.responses.map(res => (
                 <div key={res.id} style={{ alignSelf: res.isFromAdmin ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                    <div style={{ 
                      background: res.isFromAdmin ? '#6366f1' : 'var(--fk-surface-2)', 
                      color: res.isFromAdmin ? '#fff' : '#1e293b', 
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

            {/* Footer / Reply Area */}
            <div style={{ padding: '20px 24px', borderTop: '1px solid var(--fk-border-light)', background: '#fff' }}>
               <Input.TextArea 
                  rows={3} 
                  placeholder="Type your response to the customer..."
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  style={{ borderRadius: 12, marginBottom: 12, border: '1.5px solid #e2e8f0' }}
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
                    Send Reply
                 </Button>
               </div>
            </div>
          </>
        )}
      </Drawer>

      <style dangerouslySetInnerHTML={{ __html: `
        .fk-table-premium .ant-table-thead > tr > th { background: var(--fk-surface-2); font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 2px solid var(--fk-surface-2); }
        .ant-table-row:hover { background: var(--fk-surface-2) !important; }
      `}} />
    </div>
  );
}
