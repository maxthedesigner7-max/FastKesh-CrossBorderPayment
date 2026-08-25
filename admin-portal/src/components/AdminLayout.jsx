import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Avatar, Badge, Button, Dropdown, Tooltip, Breadcrumb, Popover, Spin, List, Typography } from 'antd';
import {
  LayoutDashboard, Users, Store, ArrowLeftRight, Coins,
  LogOut, User, Lock, Bell, ShieldAlert, ShieldCheck,
  ArrowDownToLine, ArrowUpToLine, Search, HelpCircle,
  ChevronDown, Settings, Globe, Activity, Terminal, History as HistoryIcon, Settings2,
  CheckCircle, XCircle, Info, ExternalLink, Percent, LifeBuoy
} from 'lucide-react';
import FastKeshLogo from './FastKeshLogo';
import NotificationCenter from './NotificationCenter';
import { globalSearch } from '../api';

const { Text } = Typography;

/* ── Route meta: maps path → { label, parent } ──────── */
const ROUTE_META = {
  '/':                            { label: 'Dashboard',    section: null },
  '/agents':                      { label: 'Agents',       section: 'People' },
  '/merchants':                   { label: 'Merchants',    section: 'People' },
  '/deposits':                    { label: 'Deposits',     section: 'Operations' },
  '/withdrawals':                 { label: 'Withdrawals',  section: 'Finance' },
  '/finance/interest-rates':      { label: 'Interest Rates',    section: 'Finance' },
  '/finance/agent-deposits':      { label: 'Agent Deposits',    section: 'Finance' },
  '/finance/agent-withdrawals':   { label: 'Agent Payouts',     section: 'Finance' },
  '/finance/withdrawals':         { label: 'Merchant Payouts',  section: 'Finance' },
  '/operations/transactions':     { label: 'Deposits',     section: 'Operations' },
  '/operations/fx-control':       { label: 'FX Rates',     section: 'Operations' },
  '/operations/disputes':         { label: 'Disputes',     section: 'Operations' },
  '/operations/risk-radar':       { label: 'Risk Radar',   section: 'Operations' },
  '/settings/profile':            { label: 'Profile',      section: 'Settings' },
  '/settings/security':           { label: 'Security',     section: 'Settings' },
  '/settings/api-keys':           { label: 'API Config',   section: 'Settings' },
  '/settings/audit':              { label: 'Audit Trail',  section: 'Settings' },
  '/documentation':               { label: 'Documentation', section: 'System' },
};

/* ── Sidebar navigation tree ─────────────────────────── */
const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/deposits',    label: 'Deposits',    icon: ArrowDownToLine },
  { path: '/withdrawals', label: 'Withdrawals', icon: ArrowUpToLine },
  {
    label: 'PEOPLE',
    children: [
      { path: '/agents',    label: 'Agents',    icon: Users },
      { path: '/merchants', label: 'Merchants', icon: Store },
    ],
  },
  {
    label: 'FINANCE',
    children: [
      { path: '/finance/interest-rates',    label: 'Interest Rates',    icon: Percent },
      { path: '/finance/agent-deposits',    label: 'Agent Deposits',    icon: ArrowDownToLine },
      { path: '/finance/agent-withdrawals', label: 'Agent Payouts',     icon: ArrowUpToLine },
      { path: '/finance/withdrawals',       label: 'Merchant Payouts',  icon: ArrowUpToLine },
    ],
  },
  {
    label: 'OPERATIONS',
    children: [
      { path: '/operations/fx-control',   label: 'FX Rates',     icon: Coins },
      { path: '/operations/disputes',     label: 'Disputes',     icon: ShieldAlert },
      { path: '/operations/risk-radar',   label: 'Risk Radar',   icon: Activity },
    ],
  },
  {
    label: 'SYSTEM SETTINGS',
    children: [
      { path: '/settings/profile',    label: 'Profile',        icon: Settings2 },
      { path: '/settings/security',   label: 'Security',       icon: ShieldAlert },
      { path: '/settings/api-keys',   label: 'API Keys',       icon: Terminal },
      { path: '/settings/webhooks',   label: 'Webhook Logs',    icon: HistoryIcon },
      { path: '/settings/support',    label: 'Support Center',  icon: LifeBuoy },
      { path: '/settings/audit',      label: 'Audit Trail',    icon: HistoryIcon },
    ],
  },
];

/* ── Help Guides ─────────────────────────────────────── */
const HELP_GUIDES = [
  {
    title: 'System Architecture',
    desc: 'Understanding the Atomic Swap & Ledger Engine.',
    icon: <Globe size={14} color="#6366f1" />,
    content: 'FastKesh operates on an Atomic Swap protocol where local payments are exchanged for USD float in real-time. Every transaction is recorded in the immutable Ledger Service.'
  },
  {
    title: 'Merchant Onboarding',
    desc: 'How to approve and configure new merchants.',
    icon: <Store size={14} color="#00b853" />,
    content: 'Review pending applications in the Merchants tab. Once approved, merchants must generate an API Key in their portal to begin transacting.'
  },
  {
    title: 'Agent Liquidity',
    desc: 'Managing agent floats and success scores.',
    icon: <Users size={14} color="#f59e0b" />,
    content: 'Agents provide the local liquidity. Admins must approve Deposit Requests to increase an agent\'s available float for transactions.'
  },
  {
    title: 'Security Protocols',
    desc: 'MFA and Session management.',
    icon: <Lock size={14} color="#ef4444" />,
    content: 'All administrative actions are audited. Multi-Factor Authentication (MFA) is enforced for sensitive operations like float adjustments.'
  }
];

/* ── NavItem ──────────────────────────────────────────── */
function NavItem({ item, location, navigate }) {
  const isActive = location.pathname === item.path;
  return (
    <div
      onClick={() => navigate(item.path)}
      className={`fk-nav-item ${isActive ? 'active' : ''}`}
    >
      <span className="nav-icon"><item.icon size={15} /></span>
      <span>{item.label}</span>
    </div>
  );
}

/* ── NavGroup ─────────────────────────────────────────── */
function NavGroup({ item, location, navigate }) {
  const isChildActive = item.children?.some(c => location.pathname === c.path);
  const [open, setOpen] = useState(isChildActive ?? true);

  return (
    <div>
      <div
        className="fk-nav-label"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
        onClick={() => setOpen(!open)}
      >
        {item.label}
        <ChevronDown size={10} style={{ opacity: 0.4, transform: open ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
      </div>
      {open && item.children.map(child => (
        <NavItem key={child.path} item={child} location={location} navigate={navigate} />
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   ADMIN LAYOUT
══════════════════════════════════════════════════════ */
export default function AdminLayout({ user, onLogout, children }) {
  const navigate  = useNavigate();
  const location  = useLocation();
  const [utcTime, setUtcTime]       = useState('');
  
  // Search State
  const [search, setSearch]         = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  /* Live UTC clock in footer */
  useEffect(() => {
    const tick = () =>
      setUtcTime(new Date().toUTCString().replace(' GMT', ' UTC').slice(0, -4));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  /* Global Search Debounce */
  useEffect(() => {
    if (!search || search.trim().length < 2) {
      setSearchResults([]);
      setSearchOpen(false);
      return;
    }
    const timer = setTimeout(() => {
      setSearchLoading(true);
      setSearchOpen(true);
      globalSearch(search).then(res => {
        setSearchResults(Array.isArray(res) ? res : []);
      }).catch(() => {
        setSearchResults([]);
      }).finally(() => {
        setSearchLoading(false);
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const meta = ROUTE_META[location.pathname] || { label: 'Page', section: null };

  /* Breadcrumb items */
  const breadcrumbItems = [
    { title: 'FastKesh' },
    ...(meta.section ? [{ title: meta.section }] : []),
    { title: meta.label },
  ];

  /* User dropdown */
  const userMenuItems = [
    {
      key: 'info',
      label: (
        <div style={{ padding: '4px 0', pointerEvents: 'none' }}>
          <div style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>{user?.fullName || 'Admin'}</div>
          <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{user?.email || 'admin@fastkesh.com'}</div>
        </div>
      ),
    },
    { type: 'divider' },
    { key: 'profile',  label: 'My Profile',  icon: <User size={13} />,     onClick: () => navigate('/settings/profile') },
    { key: 'settings', label: 'Settings',    icon: <Settings size={13} />, onClick: () => navigate('/settings/security') },
    { type: 'divider' },
    { key: 'logout',   label: 'Sign Out',    icon: <LogOut size={13} />,   danger: true, onClick: onLogout },
  ];

  /* Search Popover Content */
  const searchContent = (
    <div style={{ width: 350, maxHeight: 400, overflowY: 'auto' }}>
      {searchLoading ? (
        <div style={{ padding: 24, textAlign: 'center' }}><Spin /></div>
      ) : searchResults.length === 0 ? (
        <div style={{ padding: 16, textAlign: 'center', color: '#94a3b8' }}>No results found</div>
      ) : (
        <List
          size="small"
          dataSource={searchResults}
          renderItem={(item) => (
            <List.Item 
              style={{ cursor: 'pointer', padding: '12px 16px', transition: 'background 0.2s' }}
              className="fk-search-item"
              onClick={() => {
                navigate(item.url);
                setSearchOpen(false);
                setSearch('');
              }}
            >
              <List.Item.Meta
                avatar={
                  <Avatar size={32} style={{ background: '#f1f5f9', color: '#64748b' }}>
                    {item.type === 'Merchant' ? <Store size={14} /> : 
                     item.type === 'Agent' ? <Users size={14} /> : 
                     item.type === 'Transaction' ? <ArrowLeftRight size={14} /> :
                     item.type === 'AuditLog' ? <ShieldCheck size={14} /> :
                     <Activity size={14} />}
                  </Avatar>
                }
                title={<span style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>{item.title}</span>}
                description={<span style={{ fontSize: 12, color: '#64748b' }}>{item.type} • {item.sub}</span>}
              />
            </List.Item>
          )}
        />
      )}
    </div>
  );

  /* Help Popover Content */
  const helpContent = (
    <div style={{ width: 320, padding: '8px 4px' }}>
      <div style={{ padding: '8px 12px 16px', borderBottom: '1px solid #f1f5f9', marginBottom: 8 }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>Knowledge Center</div>
        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Essential guides for platform administration</div>
      </div>
      <List
        dataSource={HELP_GUIDES}
        renderItem={item => (
          <Popover 
            content={<div style={{ width: 280, fontSize: 12, lineHeight: 1.6, color: '#475569' }}>{item.content}</div>} 
            title={<span style={{ fontWeight: 800, fontSize: 13 }}>{item.title}</span>}
            placement="right"
          >
            <div style={{ 
              padding: '12px', 
              borderRadius: 8, 
              cursor: 'pointer', 
              transition: 'background 0.2s',
              display: 'flex',
              gap: 12,
              alignItems: 'flex-start'
            }} className="fk-help-item">
              <div style={{ 
                width: 32, 
                height: 32, 
                borderRadius: 8, 
                background: '#f8fafc', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: 2
              }}>
                {item.icon}
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>{item.title}</div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{item.desc}</div>
              </div>
            </div>
          </Popover>
        )}
      />
      <div 
        onClick={() => navigate('/documentation')}
        style={{ marginTop: 12, padding: '8px 12px', background: '#f8fafc', borderRadius: 8, textAlign: 'center', cursor: 'pointer' }}
      >
        <span style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          OPEN FULL DOCUMENTATION <ExternalLink size={12} />
        </span>
      </div>
    </div>
  );


  return (
    <div className="fk-layout">

      {/* ══ SIDEBAR ══ */}
      <aside className="fk-sidebar">

        {/* Logo */}
        <div className="fk-sidebar-logo">
          <FastKeshLogo width={110} />
        </div>

        {/* User card */}
        <div className="fk-sidebar-user">
          <Avatar
            size={32}
            src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.fullName || 'SA'}&backgroundColor=00b853&color=ffffff`}
            style={{ borderRadius: 8, flexShrink: 0 }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="fk-sidebar-user-name">{user?.fullName || 'Super Admin'}</div>
            <div className="fk-sidebar-user-status">
              <span className="fk-sidebar-user-dot" />
              Online
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="fk-nav">
          {NAV.map((item, i) =>
            item.children
              ? <NavGroup key={i} item={item} location={location} navigate={navigate} />
              : <NavItem  key={i} item={item} location={location} navigate={navigate} />
          )}
        </nav>

        {/* Sidebar logout */}
        <div className="fk-sidebar-footer">
          <div className="fk-nav-item" onClick={onLogout}>
            <span className="nav-icon"><LogOut size={15} /></span>
            <span>Sign Out</span>
          </div>
        </div>
      </aside>

      {/* ══ MAIN AREA ══ */}
      <main className="fk-main">

        {/* ── HEADER ── */}
        <header className="fk-header">

          {/* Left: Breadcrumb + page title */}
          <div className="fk-header-left">
            <Breadcrumb
              items={breadcrumbItems}
              separator="/"
              style={{ fontSize: 11.5, color: '#94a3b8' }}
            />
            <div className="fk-header-page-title">{meta.label}</div>
          </div>

          {/* Centre: Search */}
          <div className="fk-header-search">
            <Popover
               content={searchContent}
               open={searchOpen}
               onOpenChange={setSearchOpen}
               placement="bottom"
               trigger="click"
               styles={{ body: { padding: 0 } }}
            >
              <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                <Search size={13} className="fk-header-search-icon" />
                <input
                  type="text"
                  placeholder="Search merchants, agents, txns, logs..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>
            </Popover>
          </div>

          {/* Right: Actions + User */}
          <div className="fk-header-right">
            <Popover content={helpContent} trigger="click" placement="bottomRight" styles={{ body: { padding: 0 } }}>
              <Tooltip title="Help & Documentation">
                <Button type="text" size="small" icon={<HelpCircle size={17} color="#94a3b8" />} />
              </Tooltip>
            </Popover>

            <NotificationCenter />

            <div className="fk-header-divider" />

            <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
              <div className="fk-header-user">
                <Avatar
                  size={28}
                  src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.fullName || 'SA'}&backgroundColor=00b853&color=ffffff`}
                  style={{ borderRadius: 6 }}
                />
                <span className="fk-header-user-name">
                  {user?.fullName?.split(' ')[0] || 'Admin'}
                </span>
                <ChevronDown size={12} color="#94a3b8" />
              </div>
            </Dropdown>
          </div>
        </header>

        {/* ── CONTENT ── */}
        <div className="fk-content">
          {children}
        </div>

        {/* ── FOOTER ── */}
        <footer className="fk-footer">
          <div className="fk-footer-left">
            <Globe size={12} color="#94a3b8" />
            <span>FastKesh Admin Console</span>
            <span className="fk-footer-dot">·</span>
            <span>v1.0.0</span>
            <span className="fk-footer-dot">·</span>
            <span className="fk-footer-env">Production</span>
          </div>

          <div className="fk-footer-center">
            <Activity size={11} color="#00b853" />
            <span style={{ color: '#00b853', fontWeight: 500 }}>All systems operational</span>
            <span className="fk-footer-dot">·</span>
            <span>{utcTime}</span>
          </div>

          <div className="fk-footer-right">
            <a href="#" className="fk-footer-link">Documentation</a>
            <span className="fk-footer-dot">·</span>
            <a href="#" className="fk-footer-link">Support</a>
            <span className="fk-footer-dot">·</span>
            <span>© {new Date().getFullYear()} FastKesh Ltd.</span>
          </div>
        </footer>

      </main>
    </div>
  );
}
