import React, { useEffect, useState, useRef } from 'react';
import { App, Badge, Popover, List, Typography, Button, Space } from 'antd';
import { Bell, Info, CheckCircle, AlertTriangle, ShieldAlert, Check } from 'lucide-react';
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '../api';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import { useAuth } from '../context/AuthContext';

const { Text } = Typography;

export default function NotificationCenter() {
  const { notification } = App.useApp();
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [unread, setUnread] = useState(0);
  const [visible, setVisible] = useState(false);
  const clientRef = useRef(null);

  const loadNotifications = async () => {
    try {
      const data = await getNotifications();
      setList(data);
      const countData = await getUnreadCount();
      setUnread(countData.count);
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  const showNotification = (n) => {
    const icons = {
      INFO: <Info size={18} color="#3b82f6" />,
      SUCCESS: <CheckCircle size={18} color="#00b853" />,
      WARNING: <AlertTriangle size={18} color="#f59e0b" />,
      RISK: <ShieldAlert size={18} color="#ef4444" />,
    };

    notification.open({
      message: n.title,
      description: n.message,
      icon: icons[n.type] || icons.INFO,
      placement: 'topRight',
      duration: 5,
    });
  };

  useEffect(() => {
    loadNotifications();

    if (!user || !user.email) return;

    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        client.subscribe(`/user/${user.email}/queue/notifications`, (msg) => {
          const notif = JSON.parse(msg.body);
          showNotification(notif);
          loadNotifications();
        });

        client.subscribe('/topic/broadcast', (msg) => {
          const notif = JSON.parse(msg.body);
          showNotification(notif);
          loadNotifications();
        });
      },
      onStompError: (frame) => {
        console.error('Broker reported error: ' + frame.headers['message']);
        console.error('Additional details: ' + frame.body);
      },
    });

    client.activate();
    clientRef.current = client;

    return () => {
      if (clientRef.current) clientRef.current.deactivate();
    };
  }, [user]);

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      loadNotifications();
    } catch (err) {
      console.error('Failed to mark all as read', err);
    }
  };

  const handleMarkItemRead = async (id) => {
    try {
      await markAsRead(id);
      loadNotifications();
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  };

  const content = (
    <div style={{ width: 320 }}>
      <div style={{ padding: '8px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text strong>Notifications</Text>
        <Space>
           <Button type="text" size="small" onClick={handleMarkAllAsRead} disabled={unread === 0} icon={<Check size={12} />}>Mark all read</Button>
           <Button type="text" size="small" onClick={loadNotifications}>Refresh</Button>
        </Space>
      </div>
      <List
        size="small"
        dataSource={list.slice(0, 5)}
        renderItem={item => (
          <List.Item 
            style={{ padding: '12px 16px', background: item.isRead ? 'transparent' : '#f0fdf4', cursor: 'pointer' }}
            onClick={() => handleMarkItemRead(item.id)}
          >
            <List.Item.Meta
              avatar={item.type === 'SUCCESS' ? <CheckCircle size={16} color="#00b853" /> : <Info size={16} color="#3b82f6" />}
              title={<span style={{ fontSize: 13, fontWeight: item.isRead ? 400 : 700 }}>{item.title}</span>}
              description={<span style={{ fontSize: 12 }}>{item.message}</span>}
            />
          </List.Item>
        )}
      />
    </div>
  );

  return (
    <Popover 
      content={content} 
      trigger="click" 
      placement="bottomRight" 
      open={visible} 
      onOpenChange={setVisible} 
      styles={{ body: { padding: 0 } }}
    >
      <Badge count={unread} size="small" offset={[-2, 4]}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '1px solid #e2e8f0' }}>
          <Bell size={18} color="#64748b" />
        </div>
      </Badge>
    </Popover>
  );
}
