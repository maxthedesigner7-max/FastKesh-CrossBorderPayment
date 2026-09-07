import React, { useEffect, useState } from 'react';
import { AlertTriangle, LayoutDashboard, ArrowDownLeft, ArrowDownToLine, ShieldAlert, ShieldCheck, Wallet, Terminal, History as HistoryIcon, User, Lock, Contact, FileText, CreditCard, BookOpen } from 'lucide-react';
import PortalLayout from '@fastkesh/shared/PortalLayout.jsx';
import NotificationCenter from '@fastkesh/shared/NotificationCenter.jsx';
import FastKeshLogo from './FastKeshLogo';
import {
  getMerchantApiConfig,
  getNotifications, getUnreadCount, markAsRead, markAllAsRead,
} from '../api';

export const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/verification', label: 'Verification', icon: ShieldCheck },
  {
    label: 'Operations',
    children: [
      { path: '/payments',    label: 'Payments',    icon: CreditCard },
      { path: '/deposits',    label: 'Deposits',    icon: ArrowDownLeft },
      { path: '/withdrawals', label: 'Withdrawals', icon: ArrowDownToLine },
      { path: '/disputes',    label: 'Disputes',    icon: ShieldAlert },
    ],
  },
  {
    label: 'Money',
    children: [
      { path: '/balances',    label: 'Balances',    icon: Wallet },
      { path: '/customers',   label: 'Customers',   icon: Contact },
      { path: '/reports',     label: 'Reports',     icon: FileText },
    ],
  },
  {
    label: 'Developer',
    children: [
      { path: '/settings/api',      label: 'API keys',      icon: Terminal },
      { path: '/settings/webhooks', label: 'Webhook logs',  icon: HistoryIcon },
    ],
  },
  {
    label: 'Settings',
    children: [
      { path: '/settings/profile',  label: 'Profile',  icon: User },
      { path: '/settings/security', label: 'Security', icon: Lock },
      { path: '/documentation',     label: 'Guides',   icon: BookOpen },
    ],
  },
];

export const ROUTE_META = {
  __profilePath: '/settings/profile',
  __securityPath: '/settings/security',
  '/':                  { label: 'Dashboard' },
  '/verification':      { label: 'Verification' },
  '/payments':          { label: 'Payments',     section: 'Operations' },
  '/deposits':          { label: 'Deposits',     section: 'Operations' },
  '/withdrawals':       { label: 'Withdrawals',  section: 'Operations' },
  '/disputes':          { label: 'Disputes',     section: 'Operations' },
  '/balances':          { label: 'Balances',     section: 'Money' },
  '/customers':         { label: 'Customers',    section: 'Money' },
  '/reports':           { label: 'Reports',      section: 'Money' },
  '/settings/api':      { label: 'API keys',      section: 'Developer' },
  '/settings/webhooks': { label: 'Webhook logs', section: 'Developer' },
  '/settings/profile':  { label: 'Profile',      section: 'Settings' },
  '/settings/security': { label: 'Security',     section: 'Settings' },
  '/documentation':     { label: 'Guides', section: 'Settings' },
};

const HELP_GUIDES = [
  { title: 'Integration guide', desc: 'Connect via REST API.', content: 'Use the hosted Checkout or the headless API to initiate payments. Every request needs a valid API key from the API keys page.' },
  { title: 'Payment lifecycle', desc: 'Transaction states.', content: 'A payment moves INIT → ASSIGNED → VERIFIED → COMPLETED. Your USD credit is settled once the agent confirms the local receipt.' },
  { title: 'Webhook security', desc: 'Verify notifications.', content: 'Check the X-FastKesh-Signature HMAC on every incoming webhook before trusting it.' },
];

function SandboxBanner() {
  const [sandbox, setSandbox] = useState(false);
  useEffect(() => {
    getMerchantApiConfig().then((c) => setSandbox(!!c?.sandboxMode)).catch(() => {});
  }, []);
  if (!sandbox) return null;
  return (
    <div style={{
      background: 'linear-gradient(90deg, var(--fk-warning) 0%, #fbbf24 100%)',
      height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
      gap: 8, position: 'relative', zIndex: 200,
    }}>
      <AlertTriangle size={13} color="#fff" />
      <span style={{ color: '#fff', fontSize: 11, fontWeight: 800, letterSpacing: '0.05em' }}>
        SANDBOX ENVIRONMENT — TEST TRANSACTIONS ONLY
      </span>
    </div>
  );
}

export default function MerchantLayout({ user, onLogout, children }) {
  return (
    <PortalLayout
      appName="FastKesh Merchant"
      brand={<FastKeshLogo width={108} />}
      nav={NAV}
      routeMeta={ROUTE_META}
      helpItems={HELP_GUIDES}
      user={user}
      onLogout={onLogout}
      banner={<SandboxBanner />}
      notifications={<NotificationCenter api={{ getNotifications, getUnreadCount, markAsRead, markAllAsRead }} user={user} />}
    >
      {children}
    </PortalLayout>
  );
}
