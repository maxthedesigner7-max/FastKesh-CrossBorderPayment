import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Avatar, Badge, Button, Dropdown, Tooltip, Breadcrumb, Popover, List, Spin, Typography } from 'antd';
import {
  LayoutDashboard, ArrowUpCircle, ArrowDownCircle, History as HistoryIcon,
  LogOut, User, Lock, Bell, HelpCircle,
  ChevronDown, Settings, Globe, Activity, Zap, Search, Coins, ExternalLink, TrendingUp, Users
} from 'lucide-react';
import FastKeshLogo from './FastKeshLogo';
import NotificationCenter from './NotificationCenter';

const { Text } = Typography;

/* ── Route meta: maps path → { label, parent } ──────── */
const ROUTE_META = {
  '/':                            { label: 'Agent Command',    section: null },
  '/deposits':                    { label: 'Float Top-up',     section: 'Liquidity' },
  '/withdrawals':                 { label: 'Float Cashout',    section: 'Liquidity' },
  '/operations/deposits':         { label: 'Deposits',         section: 'Operations' },
  '/operations/withdrawals':      { label: 'Withdrawals',      section: 'Operations' },
  '/earnings':                    { label: 'Earnings',         section: 'Operations' },
  '/profile':                     { label: 'Agent Profile',    section: 'Settings' },
  '/profile':                     { label: 'Agent Profile',    section: 'Settings' },
  '/security':                    { label: 'Security',         section: 'Settings' },
  '/documentation':               { label: 'Documentation',    section: 'System' },
};

/* ── Sidebar navigation tree ─────────────────────────── */
const NAV = [
  { path: '/', label: 'Command Center', icon: LayoutDashboard },
  {
    label: 'LIQUIDITY',
    children: [
      { path: '/deposits',    label: 'Float Top-up',    icon: ArrowUpCircle },
      { path: '/withdrawals', label: 'Float Cashout',   icon: ArrowDownCircle },
    ],
  },
  {
    label: 'OPERATIONS',
    children: [
      { path: '/operations/deposits',    label: 'Deposits',    icon: ArrowUpCircle },
      { path: '/operations/withdrawals', label: 'Withdrawals', icon: ArrowDownCircle },
      { path: '/earnings',               label: 'Earnings',             icon: Coins },
    ],
  },
  {
    label: 'SYSTEM SETTINGS',
    children: [
      { path: '/profile',    label: 'Profile',        icon: User },
      { path: '/security',   label: 'Security',       icon: Lock },
    ],
  },
];

/* ── Agent Help Guides ─────────────────────────────────────── */
const HELP_GUIDES = [
  {
    title: 'The Agent Role',
    desc: 'Understanding your responsibilities as a partner.',
    icon: <Users size={14} color="#00b853" />,
    content: 'Verify local cash receipt and submit proof to trigger the Atomic Swap. High accuracy leads to a higher trust score and more assignments.'
  },
  {
    title: 'Float Liquidity',
    desc: 'Managing your USD operating balance.',
    icon: <Coins size={14} color="#f59e0b" />,
    content: 'Maintain a healthy float to ensure you can accept new transaction assignments. Top-up via the Float Hub when your balance is low.'
  },
  {
    title: 'Swap Verification',
    desc: 'Steps to complete a transaction assignment.',
    icon: <Zap size={14} color="#ef4444" />,
    content: 'Once you fulfill a payout, enter the provider reference (e.g. bKash Txn ID) in the verify modal to lock in your 25% commission.'
  },
  {
    title: 'Trust & Earnings',
    desc: 'How performance impacts your revenue.',
    icon: <TrendingUp size={14} color="#6366f1" />,
    content: 'Your earnings are directly tied to your successful swap volume. Performance scores are updated daily based on speed and verification accuracy.'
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
   AGENT LAYOUT
══════════════════════════════════════════════════════ */
export default function AgentLayout({ user, onLogout, children }) {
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
      // Dummy search for agent
      setSearchResults([{ title: 'Recent Transaction', type: 'Txn', sub: search, url: '/transactions' }]);
      setSearchLoading(false);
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

  /* Help Popover Content */
  const helpContent = (
    <div style={{ width: 320, padding: '8px 4px' }}>
      <div style={{ padding: '8px 12px 16px', borderBottom: '1px solid #f1f5f9', marginBottom: 8 }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>Agent Knowledge Center</div>
        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Essential guides for partners</div>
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
        style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(0, 184, 83, 0.05)', borderRadius: 8, textAlign: 'center', cursor: 'pointer' }}
      >
        <span style={{ fontSize: 11, fontWeight: 700, color: '#00b853', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          OPEN FULL DOCUMENTATION <ExternalLink size={12} />
        </span>
      </div>
    </div>
  );

  /* User dropdown */
  const userMenuItems = [
    {
      key: 'info',
      label: (
        <div style={{ padding: '4px 0', pointerEvents: 'none' }}>
          <div style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>{user?.fullName || 'Agent'}</div>
          <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{user?.email || 'agent@fastkesh.com'}</div>
        </div>
      ),
    },
    { type: 'divider' },
    { key: 'profile',  label: 'My Profile',  icon: <User size={13} />,     onClick: () => navigate('/profile') },
    { key: 'settings', label: 'Settings',    icon: <Settings size={13} />, onClick: () => navigate('/security') },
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
                    <HistoryIcon size={14} />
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


  return (
    <div className="fk-layout">

      {/* ══ SIDEBAR ══ */}
      <aside className="fk-sidebar">

        {/* Logo */}
        <div className="fk-sidebar-logo">
          <FastKeshLogo width={130} />
        </div>

        {/* User card */}
        <div className="fk-sidebar-user">
          <Avatar
            size={32}
            src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.fullName || 'AG'}&backgroundColor=00b853&color=ffffff`}
            style={{ borderRadius: 8, flexShrink: 0 }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="fk-sidebar-user-name">{user?.fullName || 'Network Agent'}</div>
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
                  placeholder="Search transactions..."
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
              <Tooltip title="Partner Support">
                <Button type="text" size="small" icon={<HelpCircle size={17} color="#94a3b8" />} />
              </Tooltip>
            </Popover>

            <NotificationCenter />

            <div className="fk-header-divider" />

            <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
              <div className="fk-header-user">
                <Avatar
                  size={28}
                  src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.fullName || 'AG'}&backgroundColor=00b853&color=ffffff`}
                  style={{ borderRadius: 6 }}
                />
                <span className="fk-header-user-name">
                  {user?.fullName?.split(' ')[0] || 'Agent'}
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
            <span>FastKesh Agent Node</span>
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
