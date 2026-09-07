import React from 'react';
import {
  LayoutDashboard, Users, Store, Coins, ShieldAlert, ShieldCheck, Activity,
  ArrowDownToLine, ArrowUpToLine, Terminal, History as HistoryIcon,
  Settings2, Percent, LifeBuoy, Wallet, FileText, Contact, UsersRound, Radio, Scale, BookOpen,
} from 'lucide-react';
import PortalLayout from '@fastkesh/shared/PortalLayout.jsx';
import NotificationCenter from '@fastkesh/shared/NotificationCenter.jsx';
import FastKeshLogo from './FastKeshLogo';
import {
  getNotifications, getUnreadCount, markAsRead, markAllAsRead, globalSearch,
} from '../api';

/* Grouped sidebar navigation (Overview · People · Money · Operations · Settings). */
export const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  {
    label: 'People',
    children: [
      { path: '/agents',           label: 'Agents',    icon: Users },
      { path: '/merchants',        label: 'Merchants', icon: Store },
      { path: '/people/kyc',       label: 'KYC review', icon: ShieldCheck },
      { path: '/people/customers', label: 'Customers', icon: Contact },
    ],
  },
  {
    label: 'Money',
    children: [
      { path: '/deposits',                  label: 'Transactions',    icon: ArrowDownToLine },
      { path: '/withdrawals',               label: 'Withdrawals',     icon: ArrowUpToLine },
      { path: '/finance/balances',          label: 'Balances',        icon: Wallet },
      { path: '/finance/settlements',       label: 'Crypto Settlements', icon: ArrowUpToLine },
      { path: '/finance/agent-deposits',    label: 'Agent deposits',  icon: ArrowDownToLine },
      { path: '/finance/agent-withdrawals', label: 'Agent withdrawals', icon: ArrowUpToLine },
      { path: '/finance/withdrawals',       label: 'Merchant Payouts', icon: ArrowUpToLine },
      { path: '/finance/interest-rates',    label: 'Interest Rates',  icon: Percent },
    ],
  },
  {
    label: 'Operations',
    children: [
      { path: '/operations/sightings',     label: 'Wallet Sightings', icon: Activity },
      { path: '/operations/payment-rails', label: 'Payment rails',    icon: Radio },
      { path: '/operations/reconciliation', label: 'Reconciliation',  icon: Scale },
      { path: '/operations/fx-control',    label: 'FX & spreads', icon: Coins },
      { path: '/operations/disputes',   label: 'Disputes',   icon: ShieldAlert },
      { path: '/operations/risk-radar', label: 'Risk radar', icon: Activity },
      { path: '/reports',               label: 'Reports',    icon: FileText },
    ],
  },
  {
    label: 'Settings',
    children: [
      { path: '/settings/team',     label: 'Team & Roles',   icon: UsersRound },
      { path: '/settings/api-keys', label: 'API keys',       icon: Terminal },
      { path: '/settings/webhooks', label: 'Webhook logs',   icon: HistoryIcon },
      { path: '/settings/support',  label: 'Support',        icon: LifeBuoy },
      { path: '/settings/audit',    label: 'Audit log',      icon: HistoryIcon },
      { path: '/settings/profile',  label: 'Profile',        icon: Settings2 },
      { path: '/settings/security', label: 'Security',       icon: ShieldAlert },
      { path: '/documentation',     label: 'Guides',         icon: BookOpen },
    ],
  },
];

export const ROUTE_META = {
  __profilePath: '/settings/profile',
  __securityPath: '/settings/security',
  '/':                            { label: 'Dashboard' },
  '/agents':                      { label: 'Agents',        section: 'People' },
  '/merchants':                   { label: 'Merchants',     section: 'People' },
  '/people/kyc':                  { label: 'KYC review',    section: 'People' },
  '/people/customers':            { label: 'Customers',     section: 'People' },
  '/deposits':                    { label: 'Transactions',  section: 'Money' },
  '/withdrawals':                 { label: 'Withdrawals',   section: 'Money' },
  '/finance/balances':            { label: 'Balances',      section: 'Money' },
  '/finance/settlements':         { label: 'Crypto Settlements', section: 'Money' },
  '/operations/sightings':        { label: 'Wallet Sightings', section: 'Operations' },
  '/operations/payment-rails':    { label: 'Payment rails',   section: 'Operations' },
  '/operations/reconciliation':   { label: 'Reconciliation',  section: 'Operations' },
  '/finance/interest-rates':      { label: 'Interest Rates', section: 'Money' },
  '/reports':                     { label: 'Reports',       section: 'Operations' },
  '/settings/team':               { label: 'Team & Roles',  section: 'Settings' },
  '/finance/agent-deposits':      { label: 'Agent deposits', section: 'Money' },
  '/finance/agent-withdrawals':   { label: 'Agent withdrawals',  section: 'Money' },
  '/finance/withdrawals':         { label: 'Merchant Payouts', section: 'Money' },
  '/operations/transactions':     { label: 'Transactions',   section: 'Operations' },
  '/operations/fx-control':       { label: 'FX & spreads',   section: 'Operations' },
  '/operations/disputes':         { label: 'Disputes',       section: 'Operations' },
  '/operations/risk-radar':       { label: 'Risk radar',     section: 'Operations' },
  '/settings/profile':            { label: 'Profile',        section: 'Settings' },
  '/settings/security':           { label: 'Security',       section: 'Settings' },
  '/settings/api-keys':           { label: 'API keys',       section: 'Settings' },
  '/settings/webhooks':           { label: 'Webhook logs',   section: 'Settings' },
  '/settings/support':            { label: 'Support',        section: 'Settings' },
  '/settings/audit':              { label: 'Audit log',      section: 'Settings' },
  '/documentation':               { label: 'Guides',         section: 'Settings' },
};

const HELP_GUIDES = [
  { title: 'Settlement & ledger', desc: 'How settlement works.', content: 'Local payments are exchanged for USD float in real time. Every movement is an immutable ledger entry — balances are derived, never stored.' },
  { title: 'Merchant onboarding', desc: 'Approve & configure merchants.', content: 'Review pending merchants, edit their profile and commission, approve KYC, then activate. They generate an API key from their own portal.' },
  { title: 'Agent liquidity', desc: 'Floats & success scores.', content: 'Agents provide local liquidity. Approve their deposit requests to raise available float; the success score adjusts automatically per transaction.' },
];

export default function AdminLayout({ user, onLogout, children }) {
  return (
    <PortalLayout
      appName="FastKesh Admin Console"
      brand={<FastKeshLogo width={108} />}
      nav={NAV}
      routeMeta={ROUTE_META}
      helpItems={HELP_GUIDES}
      user={user}
      onLogout={onLogout}
      onSearch={globalSearch}
      notifications={<NotificationCenter api={{ getNotifications, getUnreadCount, markAsRead, markAllAsRead }} user={user} />}
    >
      {children}
    </PortalLayout>
  );
}
