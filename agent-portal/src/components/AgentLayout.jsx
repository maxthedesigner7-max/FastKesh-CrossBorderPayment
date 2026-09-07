import React from 'react';
import { LayoutDashboard, ArrowUpCircle, ArrowDownCircle, Coins, User, Lock, Contact, FileText, Smartphone, BookOpen, ShieldCheck } from 'lucide-react';
import PortalLayout from '@fastkesh/shared/PortalLayout.jsx';
import NotificationCenter from '@fastkesh/shared/NotificationCenter.jsx';
import FastKeshLogo from './FastKeshLogo';
import {
  getNotifications, getUnreadCount, markAsRead, markAllAsRead,
} from '../api';

export const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/verification', label: 'Verification', icon: ShieldCheck },
  {
    label: 'Liquidity',
    children: [
      { path: '/deposits',    label: 'Float Top-up',  icon: ArrowUpCircle },
      { path: '/withdrawals', label: 'Float Cashout', icon: ArrowDownCircle },
    ],
  },
  {
    label: 'Operations',
    children: [
      { path: '/operations/deposits',    label: 'Customer Deposits',   icon: ArrowUpCircle },
      { path: '/operations/withdrawals', label: 'Merchant Payouts',    icon: ArrowDownCircle },
      { path: '/earnings',               label: 'Earnings',            icon: Coins },
      { path: '/customers',              label: 'Customers',           icon: Contact },
      { path: '/reports',                label: 'Reports',             icon: FileText },
    ],
  },
  {
    label: 'Settings',
    children: [
      { path: '/forwarder', label: 'SMS Forwarder', icon: Smartphone },
      { path: '/profile',   label: 'Profile',       icon: User },
      { path: '/security',  label: 'Security',      icon: Lock },
      { path: '/documentation', label: 'Guides',    icon: BookOpen },
    ],
  },
];

export const ROUTE_META = {
  __profilePath: '/profile',
  __securityPath: '/security',
  '/':                        { label: 'Dashboard' },
  '/verification':            { label: 'Verification' },
  '/deposits':                { label: 'Float Top-up',    section: 'Liquidity' },
  '/withdrawals':             { label: 'Float Cashout',   section: 'Liquidity' },
  '/operations/deposits':     { label: 'Customer Deposits', section: 'Operations' },
  '/operations/withdrawals':  { label: 'Merchant Payouts', section: 'Operations' },
  '/earnings':                { label: 'Earnings',        section: 'Operations' },
  '/customers':               { label: 'Customers',       section: 'Operations' },
  '/reports':                 { label: 'Reports',         section: 'Operations' },
  '/forwarder':               { label: 'SMS Forwarder',   section: 'Settings' },
  '/profile':                 { label: 'Profile',         section: 'Settings' },
  '/security':                { label: 'Security',        section: 'Settings' },
  '/documentation':           { label: 'Guides',          section: 'Settings' },
};

const HELP_GUIDES = [
  { title: 'The Agent Role', desc: 'Your responsibilities.', content: 'You provide local liquidity: customers pay you via bKash/Nagad/Rocket, you confirm receipt, and your USD float settles the merchant.' },
  { title: 'Managing Float', desc: 'Top-up and cashout.', content: 'Request a float top-up (subject to admin approval) to raise your capacity. Cash out settled USD to your bank when idle float builds up.' },
  { title: 'Confirming Payments', desc: 'Verify local receipt.', content: 'Confirm only once the customer\'s payment has actually landed. Confirming without receipt is a serious breach and affects your success score.' },
];

export default function AgentLayout({ user, onLogout, children }) {
  return (
    <PortalLayout
      appName="FastKesh Agent"
      brand={<FastKeshLogo width={108} />}
      nav={NAV}
      routeMeta={ROUTE_META}
      helpItems={HELP_GUIDES}
      user={user}
      onLogout={onLogout}
      notifications={<NotificationCenter api={{ getNotifications, getUnreadCount, markAsRead, markAllAsRead }} user={user} />}
    >
      {children}
    </PortalLayout>
  );
}
