import React, { useEffect, useState } from 'react';
import { Table, Tag, Dropdown, Button, App, Modal, Select } from 'antd';
import { MoreHorizontal, KeyRound, UserX, ShieldCheck } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import { avatarDataUri } from '@fastkesh/shared/InitialsAvatar.jsx';
import { Avatar } from 'antd';
import { getUsers, updateUser, resetUserPassword, deactivateUser } from '../api';

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'MERCHANT', 'AGENT'];

export default function Team() {
  const { message } = App.useApp();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => { setLoading(true); getUsers().then((r) => setRows(Array.isArray(r) ? r : [])).catch(() => setRows([])).finally(() => setLoading(false)); };
  useEffect(load, []);

  const changeRole = (u, role) => updateUser(u.id, { role }).then(() => { message.success('Role updated'); load(); }).catch((e) => message.error(e.message || 'Failed'));
  const toggleActive = (u) => updateUser(u.id, { active: !u.active }).then(() => { message.success(u.active ? 'Deactivated' : 'Reactivated'); load(); }).catch((e) => message.error(e.message || 'Failed'));
  const resetPw = (u) => resetUserPassword(u.id).then((res) => Modal.success({
    title: 'Temporary password issued',
    content: <div style={{ marginTop: 12 }}>
      <div style={{ color: 'var(--fk-text-muted)', fontSize: 13, marginBottom: 8 }}>Relay this to {u.email} securely. They must change it on next sign-in.</div>
      <code style={{ background: 'var(--fk-surface-2)', padding: '8px 12px', borderRadius: 6, wordBreak: 'break-all' }}>{res.tempPassword}</code>
    </div>,
  })).catch((e) => message.error(e.message || 'Failed'));

  const cols = [
    { title: 'Member', dataIndex: 'fullName', render: (n, r) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Avatar size={30} src={avatarDataUri(n || r.email)} style={{ borderRadius: 8 }} />
        <div>
          <div style={{ fontWeight: 600, fontSize: 13 }}>{n || '—'}</div>
          <div style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{r.email}</div>
        </div>
      </div>
    ) },
    { title: 'Role', dataIndex: 'role', render: (role, r) => (
      <Select size="small" value={role} style={{ width: 150 }} options={ROLES.map((x) => ({ value: x, label: x }))} onChange={(v) => changeRole(r, v)} />
    ) },
    { title: 'Status', dataIndex: 'active', render: (a) => <Tag color={a ? 'success' : 'error'}>{a ? 'ACTIVE' : 'DISABLED'}</Tag> },
    { title: '2FA', dataIndex: 'twoFactorEnabled', render: (v) => v ? <ShieldCheck size={15} color="var(--fk-success)" /> : <span style={{ color: 'var(--fk-text-muted)' }}>—</span> },
    { title: 'Last login', dataIndex: 'lastLogin', render: (v) => <span style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{v ? new Date(v).toLocaleString() : 'never'}</span> },
    { title: '', align: 'right', render: (_, r) => (
      <Dropdown trigger={['click']} menu={{ items: [
        { key: 'pw', label: 'Reset password', icon: <KeyRound size={14} />, onClick: () => resetPw(r) },
        { key: 'active', label: r.active ? 'Deactivate' : 'Reactivate', icon: <UserX size={14} />, danger: r.active, onClick: () => toggleActive(r) },
      ] }}>
        <Button type="text" icon={<MoreHorizontal size={18} color="var(--fk-text-muted)" />} />
      </Dropdown>
    ) },
  ];

  return (
    <div className="fade-in">
      <PageHeader title="Team & Roles" subtitle="Portal and staff accounts" />
      <div className="fk-card">
        <Table dataSource={rows} columns={cols} rowKey="id" size="small" loading={loading} pagination={false} />
      </div>
    </div>
  );
}
