import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Avatar, Breadcrumb, Button, Dropdown, Popover, List, Tooltip } from 'antd';
import {
  ChevronDown, LogOut, User, Settings, HelpCircle, Sun, Moon,
  PanelLeftClose, PanelLeftOpen, Menu, Search,
} from 'lucide-react';
import { avatarDataUri } from './InitialsAvatar.jsx';
import { useFKTheme } from './ThemeProvider.jsx';
import CommandPalette from './CommandPalette.jsx';

// Below this width the sidebar becomes an off-canvas drawer.
// Keep in sync with the @media block in styles/base.css.
const MOBILE_MQ = '(max-width: 899px)';

/* ── nav rendering ─────────────────────────────────────── */
function NavItem({ item, pathname, navigate, collapsed }) {
  const active = pathname === item.path;
  const go = () => navigate(item.path);
  const node = (
    <div
      role="link"
      tabIndex={0}
      aria-current={active ? 'page' : undefined}
      onClick={go}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }}
      className={`fk-nav-item ${active ? 'active' : ''}`}
    >
      <span className="nav-icon">{item.icon ? <item.icon size={15} /> : null}</span>
      <span className="fk-nav-text">{item.label}</span>
    </div>
  );
  return collapsed ? <Tooltip title={item.label} placement="right" mouseEnterDelay={0.15}>{node}</Tooltip> : node;
}

function NavGroup({ item, pathname, navigate, collapsed }) {
  // Groups render expanded by default; clicking the section header collapses them.
  const [open, setOpen] = useState(true);
  return (
    <div>
      {!collapsed ? (
        <div
          className="fk-nav-label"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
          onClick={() => setOpen(!open)}
        >
          {item.label}
          <ChevronDown size={10} style={{ opacity: 0.4, transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
        </div>
      ) : (
        <div className="fk-nav-label" />
      )}
      {(open || collapsed) && item.children.map((c) => (
        <NavItem key={c.path} item={c} pathname={pathname} navigate={navigate} collapsed={collapsed} />
      ))}
    </div>
  );
}

/* ── layout ────────────────────────────────────────────── */
export default function PortalLayout({
  appName = 'FastKesh',
  env = 'Production',
  brand,
  nav = [],
  routeMeta = {},
  user,
  onLogout,
  notifications = null,
  helpItems = null,
  banner = null,
  onSearch = null,
  children,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { resolved, toggle } = useFKTheme();

  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('fk-sidebar-collapsed') === '1'; } catch { return false; }
  });
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => (typeof window !== 'undefined' ? window.matchMedia(MOBILE_MQ).matches : false),
  );

  // the 60px rail is a desktop affordance; on mobile the drawer always shows full content
  const railCollapsed = collapsed && !isMobile;

  const setCollapsedPersist = useCallback((v) => {
    setCollapsed(v);
    try { localStorage.setItem('fk-sidebar-collapsed', v ? '1' : '0'); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // close the drawer on route change or when leaving the mobile breakpoint
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
  useEffect(() => { if (!isMobile) setMobileOpen(false); }, [isMobile]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdkOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const meta = routeMeta[location.pathname] || { label: 'Page', section: null };
  const crumbs = [
    { title: appName },
    ...(meta.section ? [{ title: meta.section }] : []),
    { title: meta.label },
  ];

  const userMenuItems = [
    {
      key: 'info',
      label: (
        <div style={{ padding: '4px 0', pointerEvents: 'none' }}>
          <div style={{ fontWeight: 600, fontSize: 13 }}>{user?.fullName || 'User'}</div>
          <div style={{ fontSize: 11.5, color: 'var(--fk-text-muted)' }}>{user?.email || ''}</div>
        </div>
      ),
    },
    { type: 'divider' },
    { key: 'profile', label: 'My Profile', icon: <User size={13} />, onClick: () => navigate(routeMeta.__profilePath || '/settings/profile') },
    { key: 'security', label: 'Security', icon: <Settings size={13} />, onClick: () => navigate(routeMeta.__securityPath || '/settings/security') },
    { type: 'divider' },
    { key: 'logout', label: 'Sign Out', icon: <LogOut size={13} />, danger: true, onClick: onLogout },
  ];

  const helpContent = helpItems && (
    <div style={{ width: 320, padding: '8px 4px' }}>
      <div style={{ padding: '8px 12px 14px', borderBottom: '1px solid var(--fk-border-light)', marginBottom: 6 }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>Help</div>
        <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', marginTop: 2 }}>Guides for this portal</div>
      </div>
      <List
        dataSource={helpItems}
        renderItem={(it) => (
          <Popover
            content={<div style={{ width: 280, fontSize: 12, lineHeight: 1.6, color: 'var(--fk-text-secondary)' }}>{it.content}</div>}
            title={<span style={{ fontWeight: 600, fontSize: 13 }}>{it.title}</span>}
            placement="right"
          >
            <div className="fk-cmdk-item" style={{ alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{it.title}</div>
                <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', marginTop: 2 }}>{it.desc}</div>
              </div>
            </div>
          </Popover>
        )}
      />
    </div>
  );

  const cmdkActions = [
    { label: resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', icon: resolved === 'dark' ? Sun : Moon, run: toggle },
    { label: 'Sign out', icon: LogOut, run: onLogout },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {banner}
      <div className="fk-layout" style={{ flex: 1, minHeight: 0, height: 'auto' }}>
        <aside className={`fk-sidebar ${railCollapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`}>
          <div className="fk-sidebar-logo">
            {railCollapsed
              ? <div style={{ width: 24, height: 24, borderRadius: 7, background: 'var(--fk-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--fk-on-primary)', fontWeight: 800, fontSize: 13 }}>F</div>
              : (brand || <span style={{ fontWeight: 800, letterSpacing: '-0.02em' }}>FastKesh</span>)}
          </div>

          {!railCollapsed && (
            <div className="fk-sidebar-user">
              <Avatar size={30} src={avatarDataUri(user?.fullName || appName)} style={{ borderRadius: 8, flexShrink: 0 }} />
              <div className="fk-sidebar-user-meta" style={{ flex: 1, minWidth: 0 }}>
                <div className="fk-sidebar-user-name">{user?.fullName || 'User'}</div>
                <div className="fk-sidebar-user-status"><span className="fk-sidebar-user-dot" />Online</div>
              </div>
            </div>
          )}

          <nav className="fk-nav">
            {nav.map((item, i) =>
              item.children
                ? <NavGroup key={i} item={item} pathname={location.pathname} navigate={navigate} collapsed={railCollapsed} />
                : <NavItem key={i} item={item} pathname={location.pathname} navigate={navigate} collapsed={railCollapsed} />
            )}
          </nav>

          <div className="fk-sidebar-footer">
            <button type="button" className="fk-nav-item" onClick={onLogout}>
              <span className="nav-icon"><LogOut size={15} /></span>
              <span className="fk-nav-text">Sign Out</span>
            </button>
          </div>
        </aside>

        <div
          className={`fk-scrim ${mobileOpen ? 'is-open' : ''}`}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />

        <main className="fk-main">
          <header className="fk-header">
            <div className="fk-header-left" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="fk-header-menu-btn"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
              >
                <Menu size={18} />
              </button>
              <button
                type="button"
                className="fk-sidebar-collapse-btn"
                onClick={() => setCollapsedPersist(!collapsed)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
              </button>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <Breadcrumb items={crumbs} separator="/" style={{ fontSize: 11 }} />
                <div className="fk-header-page-title">{meta.label}</div>
              </div>
            </div>

            <div
              className="fk-header-search"
              role="button"
              tabIndex={0}
              onClick={() => setCmdkOpen(true)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCmdkOpen(true); } }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.6, flexShrink: 0 }}>
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
              </svg>
              <span>Search & jump…</span>
              <span className="kbd">⌘K</span>
            </div>

            <div className="fk-header-right">
              <button
                type="button"
                className="fk-header-search-btn"
                onClick={() => setCmdkOpen(true)}
                aria-label="Search and jump"
              >
                <Search size={17} />
              </button>
              {helpContent && (
                <Popover content={helpContent} trigger="click" placement="bottomRight" styles={{ body: { padding: 0 } }}>
                  <Tooltip title="Help">
                    <button type="button" className="fk-header-icon-btn" aria-label="Help"><HelpCircle size={17} /></button>
                  </Tooltip>
                </Popover>
              )}
              <Tooltip title={resolved === 'dark' ? 'Light mode' : 'Dark mode'}>
                <button
                  type="button"
                  className="fk-header-icon-btn"
                  onClick={toggle}
                  aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                  {resolved === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                </button>
              </Tooltip>
              {notifications}
              <div className="fk-header-divider" />
              <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
                <button type="button" className="fk-header-user" aria-label="Account menu" aria-haspopup="menu">
                  <Avatar size={26} src={avatarDataUri(user?.fullName || appName)} style={{ borderRadius: 6 }} />
                  <span className="fk-header-user-name">{user?.fullName?.split(' ')[0] || 'User'}</span>
                  <ChevronDown size={12} color="var(--fk-text-muted)" />
                </button>
              </Dropdown>
            </div>
          </header>

          <div className="fk-content">{children}</div>

          <footer className="fk-footer">
            <div className="fk-footer-left">
              <span>{appName}</span>
              <span className="fk-footer-dot">·</span>
              <span>v1.0.0</span>
              <span className="fk-footer-dot">·</span>
              <span className="fk-footer-env">{env}</span>
            </div>
            <div className="fk-footer-right">
              <span>© {new Date().getFullYear()} FastKesh Ltd.</span>
            </div>
          </footer>
        </main>
      </div>

      <CommandPalette
        open={cmdkOpen}
        onClose={() => setCmdkOpen(false)}
        nav={nav}
        actions={cmdkActions}
        onNavigate={(p) => navigate(p)}
        onSearch={onSearch}
      />
    </div>
  );
}
