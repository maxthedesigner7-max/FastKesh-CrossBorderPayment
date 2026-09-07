import React, { useEffect, useState, useRef } from 'react';
import { App, Badge, Popover, List, Typography, Button, Space } from 'antd';
import { Bell, Info, CheckCircle, AlertTriangle, ShieldAlert, Check } from 'lucide-react';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';

const { Text } = Typography;

/**
 * NotificationCenter — shared bell + realtime STOMP feed.
 *
 * Props:
 *   api  — { getNotifications, getUnreadCount, markAsRead, markAllAsRead }
 *          (each portal passes its own bound api-client fns)
 *   user — the signed-in user object ({ email, ... }); the WS subscription is
 *          keyed on user.email
 */
export default function NotificationCenter({ api, user }) {
  const { notification } = App.useApp();
  const [list, setList] = useState([]);
  const [unread, setUnread] = useState(0);
  const [visible, setVisible] = useState(false);
  const clientRef = useRef(null);

  const load = async () => {
    try {
      const data = await api.getNotifications();
      setList(Array.isArray(data) ? data : []);
      const countData = await api.getUnreadCount();
      setUnread(countData?.count ?? 0);
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  const show = (n) => {
    const icons = {
      INFO: <Info size={18} color="var(--fk-info)" />,
      SUCCESS: <CheckCircle size={18} color="var(--fk-success)" />,
      WARNING: <AlertTriangle size={18} color="var(--fk-warning)" />,
      RISK: <ShieldAlert size={18} color="var(--fk-danger)" />,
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
    load();
    if (!user || !user.email) return;

    const client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        client.subscribe(`/user/${user.email}/queue/notifications`, (msg) => {
          show(JSON.parse(msg.body));
          load();
        });
        client.subscribe('/topic/broadcast', (msg) => {
          show(JSON.parse(msg.body));
          load();
        });
      },
      onStompError: (frame) => {
        console.error('Broker error:', frame.headers['message'], frame.body);
      },
    });
    client.activate();
    clientRef.current = client;
    return () => { if (clientRef.current) clientRef.current.deactivate(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const markAll = async () => {
    try { await api.markAllAsRead(); load(); } catch (err) { console.error(err); }
  };
  const markItem = async (id) => {
    try { await api.markAsRead(id); load(); } catch (err) { console.error(err); }
  };

  const content = (
    <div style={{ width: 320 }}>
      <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text strong>Notifications</Text>
        <Space>
          <Button type="text" size="small" onClick={markAll} disabled={unread === 0} icon={<Check size={12} />}>Mark all read</Button>
          <Button type="text" size="small" onClick={load}>Refresh</Button>
        </Space>
      </div>
      <List
        size="small"
        dataSource={list.slice(0, 6)}
        locale={{ emptyText: <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Nothing yet</span> }}
        renderItem={(item) => (
          <List.Item
            style={{ padding: '12px 16px', background: item.isRead ? 'transparent' : 'var(--fk-primary-soft)', cursor: 'pointer' }}
            onClick={() => markItem(item.id)}
          >
            <List.Item.Meta
              avatar={item.type === 'SUCCESS'
                ? <CheckCircle size={16} color="var(--fk-success)" />
                : <Info size={16} color="var(--fk-info)" />}
              title={<span style={{ fontSize: 13, fontWeight: item.isRead ? 400 : 700 }}>{item.title}</span>}
              description={<span style={{ fontSize: 12 }}>{item.message}</span>}
            />
          </List.Item>
        )}
      />
    </div>
  );

  return (
    <Popover content={content} trigger="click" placement="bottomRight" open={visible} onOpenChange={setVisible} styles={{ body: { padding: 0 } }}>
      <Badge count={unread} size="small" offset={[-2, 4]}>
        <div className="fk-header-icon-btn"><Bell size={17} /></div>
      </Badge>
    </Popover>
  );
}
