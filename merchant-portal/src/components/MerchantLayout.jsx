import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ArrowLeftRight, 
  ArrowDownToLine, 
  ArrowDownLeft,
  User, 
  Lock, 
  Key, 
  LogOut, 
  Bell,
  Search,
  ShieldAlert,
  HelpCircle,
  Globe,
  Activity,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Settings,
  History as HistoryIcon,
  BarChart3,
  ExternalLink,
  Terminal,
  Wallet
} from 'lucide-react';
import { Avatar, Badge, Button, Space, Dropdown, Breadcrumb, Popover, List, Typography, Tooltip } from 'antd';
import FastKeshLogo from './FastKeshLogo';
import NotificationCenter from './NotificationCenter';
import dayjs from 'dayjs';
import { getMerchantApiConfig } from '../api';
import { AlertTriangle } from 'lucide-react';

const { Text } = Typography;

/* ── Route meta: maps path → { label, section } ──────── */
const ROUTE_META = {
  '/':                   { label: 'Dashboard',           section: null },
  '/deposits':           { label: 'Deposits',            section: 'Operations' },
  '/withdrawals':        { label: 'Withdrawals',         section: 'Operations' },
  '/settlements':        { label: 'Settlements',         section: 'Finance' },
  '/settings/profile':   { label: 'Profile',             section: 'Settings' },
  '/settings/security':  { label: 'Security',            section: 'Settings' },
  '/settings/api':       { label: 'Developer Hub',       section: 'Settings' },
  '/settings/webhooks':  { label: 'Webhook Logs',        section: 'Settings' },
  '/disputes':           { label: 'Disputes',            section: 'Operations' },
  '/documentation':      { label: 'Documentation',       section: 'System' },
};

/* ── Sidebar navigation tree ─────────────────────────── */
const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  {
    label: 'OPERATIONS',
    children: [
      { path: '/deposits',    label: 'Deposits',      icon: ArrowDownLeft },
      { path: '/withdrawals', label: 'Withdrawals',   icon: ArrowDownToLine },
      { path: '/disputes',    label: 'Disputes',      icon: ShieldAlert },
    ],
  },
  {
    label: 'FINANCE',
    children: [
      { path: '/settlements', label: 'Settlements',   icon: Wallet },
    ],
  },
  {
    label: 'DEVELOPER',
    children: [
      { path: '/settings/api',        label: 'Developer Hub',  icon: Terminal },
      { path: '/settings/webhooks',   label: 'Webhook Logs',    icon: HistoryIcon },
    ],
  },
  {
    label: 'SYSTEM SETTINGS',
    children: [
      { path: '/settings/profile',    label: 'Profile',        icon: User },
      { path: '/settings/security',   label: 'Security',       icon: Lock },
    ],
  },
];

/* ── Merchant Help Guides ─────────────────────────────────────── */
const HELP_GUIDES = [
  {
    title: 'Integration Guide',
    desc: 'How to connect your platform via REST API.',
    icon: <Terminal size={14} color="#6366f1" />,
    content: 'Integrate the FastKesh Checkout UI or use our headless API to initiate payments. All requests require a valid Production API Key from the Developer Hub.'
  },
  {
    title: 'Payment Lifecycles',
    desc: 'Understanding transaction states and flows.',
    icon: <ArrowLeftRight size={14} color="#00b853" />,
    content: 'Monitor your transactions from INITIALIZED to SUCCESS. Our Atomic Swap ensures that funds are only settled once the local payout is verified.'
  },
  {
    title: 'Webhook Security',
    desc: 'Securing your automated notifications.',
    icon: <ShieldCheck size={14} color="#f59e0b" />,
    content: 'Verify the X-FastKesh-Signature on all incoming webhooks to ensure notifications are authentic and have not been tampered with.'
  },
  {
    title: 'Settlement Vault',
    desc: 'Managing your payouts and reserves.',
    icon: <ArrowDownToLine size={14} color="#ef4444" />,
    content: 'Withdraw your settled funds directly to your business bank account. Review daily settlement logs in the Settlement Vault section.'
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

export default function MerchantLayout({ children, user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [utcTime, setUtcTime] = useState(dayjs().format('ddd, DD MMM YYYY HH:mm:ss') + ' UTC');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [isSandbox, setIsSandbox] = useState(false);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const config = await getMerchantApiConfig();
        setIsSandbox(config.sandboxMode);
      } catch (err) {
        console.error("Failed to load environment config", err);
      }
    };
    loadConfig();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setUtcTime(dayjs().format('ddd, DD MMM YYYY HH:mm:ss') + ' UTC');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const meta = ROUTE_META[location.pathname] || { label: 'Merchant Hub', section: null };
  
  const breadcrumbItems = [
    { title: 'FastKesh' },
    ...(meta.section ? [{ title: meta.section }] : []),
    { title: meta.label }
  ];

  /* Help Popover Content */
  const helpContent = (
    <div style={{ width: 320, padding: '8px 4px' }}>
      <div style={{ padding: '8px 12px 16px', borderBottom: '1px solid #f1f5f9', marginBottom: 8 }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>Merchant Knowledge Center</div>
        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Essential guides for business integration</div>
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
        style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(99, 102, 241, 0.05)', borderRadius: 8, textAlign: 'center', cursor: 'pointer' }}
      >
        <span style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          OPEN FULL DOCUMENTATION <ExternalLink size={12} />
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Global Sandbox Banner */}
      {isSandbox && (
        <div style={{ 
          background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)', 
          height: 32, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          gap: 8,
          position: 'relative',
          zIndex: 200,
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <AlertTriangle size={14} color="#fff" />
          <span style={{ color: '#fff', fontSize: 11, fontWeight: 800, letterSpacing: '0.05em' }}>
            SANDBOX ENVIRONMENT ACTIVE — TEST TRANSACTIONS ONLY
          </span>
          <AlertTriangle size={14} color="#fff" />
        </div>
      )}

      <div className="fk-layout" style={{ height: isSandbox ? 'calc(100vh - 32px)' : '100vh' }}>

      {/* ══ SIDEBAR ══ */}
      <aside className="fk-sidebar">
        <div className="fk-sidebar-logo">
          <FastKeshLogo width={130} />
        </div>

        <div className="fk-sidebar-user">
          <Avatar
            size={36}
            src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.fullName || 'MP'}&backgroundColor=00b853&color=ffffff`}
            style={{ borderRadius: 8, flexShrink: 0 }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="fk-sidebar-user-name" style={{ fontWeight: 700 }}>{user?.fullName || 'Merchant Admin'}</div>
            <div className="fk-sidebar-user-status">
              <span className="fk-sidebar-user-dot" />
              Online
            </div>
          </div>
        </div>

        <nav className="fk-nav">
          {NAV.map((item, i) =>
            item.children
              ? <NavGroup key={i} item={item} location={location} navigate={navigate} />
              : <NavItem  key={i} item={item} location={location} navigate={navigate} />
          )}
        </nav>

        <div className="fk-sidebar-footer">
          <div className="fk-nav-item" onClick={onLogout}>
            <span className="nav-icon"><LogOut size={15} /></span>
            <span>Sign Out</span>
          </div>
        </div>
      </aside>

      {/* ══ MAIN AREA ══ */}
      <main className="fk-main">
        
        <header className="fk-header">
          <div className="fk-header-left">
            <Breadcrumb
              items={breadcrumbItems}
              separator="/"
              style={{ fontSize: 11.5, color: '#94a3b8' }}
            />
            <div className="fk-header-page-title">{meta.label}</div>
          </div>

          <div className="fk-header-search">
            <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
              <Search size={13} className="fk-header-search-icon" />
              <input
                type="text"
                placeholder="Search transactions, disputes..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div className="fk-header-right">
            <Popover content={helpContent} trigger="click" placement="bottomRight" styles={{ body: { padding: 0 } }}>
              <Tooltip title="Merchant Support">
                <Button type="text" size="small" icon={<HelpCircle size={18} color="#94a3b8" />} />
              </Tooltip>
            </Popover>
            
            <NotificationCenter />

            <div className="fk-header-divider" />

            <Dropdown 
              menu={{ 
                items: [
                  { key: 'profile', label: 'Organization Profile', icon: <User size={14} />, onClick: () => navigate('/settings/profile') },
                  { key: 'security', label: 'Security Settings', icon: <Lock size={14} />, onClick: () => navigate('/settings/security') },
                  { type: 'divider' },
                  { key: 'logout', label: 'Sign Out', icon: <LogOut size={14} />, danger: true, onClick: onLogout },
                ] 
              }} 
              trigger={['click']} 
              placement="bottomRight"
            >
              <div className="fk-header-user">
                <Avatar
                  size={28}
                  src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.fullName || 'MP'}&backgroundColor=00b853&color=ffffff`}
                  style={{ borderRadius: 6 }}
                />
                <span className="fk-header-user-name">
                  {user?.fullName?.split(' ')[0] || 'Merchant'}
                </span>
                <ChevronDown size={12} color="#94a3b8" />
              </div>
            </Dropdown>
          </div>
        </header>

        <div className="fk-content fade-in">
          {children}
        </div>

        <footer className="fk-footer">
          <div className="fk-footer-left">
            <Globe size={12} color="#94a3b8" />
            <span>FastKesh Merchant Terminal</span>
            <span className="fk-footer-dot">·</span>
            <span>v1.0.0</span>
            <span className="fk-footer-dot">·</span>
            <span className="fk-footer-env">Production</span>
          </div>

          <div className="fk-footer-center">
            <Activity size={11} color="#00b853" />
            <span style={{ color: '#00b853', fontWeight: 500 }}>Gateway Active</span>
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

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(0, 184, 83, 0.4); }
          70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(0, 184, 83, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(0, 184, 83, 0); }
        }
      `}} />
    </div>
    </>
  );
}
