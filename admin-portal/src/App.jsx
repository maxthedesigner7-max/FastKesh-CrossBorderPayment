import React, { lazy, Suspense } from 'react';
import { ConfigProvider, App as AntApp, Empty, Spin } from 'antd';
import { ErrorBoundary } from '@fastkesh/shared/ErrorBoundary.jsx';
import { FKThemeProvider, useFKTheme } from '@fastkesh/shared/ThemeProvider.jsx';
import enUS from 'antd/locale/en_US';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import './index.css';

import ForcePasswordChange from '@fastkesh/shared/ForcePasswordChange.jsx';
import FastKeshLogo from './components/FastKeshLogo';
import { changePassword } from './api';
import { useAuth } from './context/AuthContext';
import AdminLayout from './components/AdminLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';

// Route-level code-splitting: everything past the landing view loads on demand.
const Agents = lazy(() => import('./pages/Agents'));
const Merchants = lazy(() => import('./pages/Merchants'));
const KycReview = lazy(() => import('./pages/KycReview'));
const FxControl = lazy(() => import('./pages/FxControl'));
const Disputes = lazy(() => import('./pages/Disputes'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Profile = lazy(() => import('./pages/Profile'));
const Security = lazy(() => import('./pages/Security'));
const ApiConfig = lazy(() => import('./pages/ApiConfig'));
const Withdrawals = lazy(() => import('./pages/Withdrawals'));
const AgentDeposits = lazy(() => import('./pages/AgentDeposits'));
const AgentWithdrawalManagement = lazy(() => import('./pages/AgentWithdrawalManagement'));
const AuditLogs = lazy(() => import('./pages/AuditLogs'));
const WebhookLogs = lazy(() => import('./pages/WebhookLogs'));
const Support = lazy(() => import('./pages/Support'));
const RiskRadar = lazy(() => import('./pages/RiskRadar'));
const Documentation = lazy(() => import('./pages/Documentation'));
const AdminInterestSettings = lazy(() => import('./pages/AdminInterestSettings'));
const Balances = lazy(() => import('./pages/Balances'));
const Reports = lazy(() => import('./pages/Reports'));
const Customers = lazy(() => import('./pages/Customers'));
const Team = lazy(() => import('./pages/Team'));
const Settlements = lazy(() => import('./pages/Settlements'));
const Sightings = lazy(() => import('./pages/Sightings'));
const PaymentRails = lazy(() => import('./pages/PaymentRails'));
const Reconciliation = lazy(() => import('./pages/Reconciliation'));

import { makeAntTheme } from './theme';

dayjs.locale('en');

const RouteFallback = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 240 }}>
    <Spin size="large" />
  </div>
);

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('fk_admin_token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

/**
 * AppShell is rendered *inside* <AntApp> so it can call AntApp.useApp()
 * and get a message instance that respects the dynamic ConfigProvider theme.
 */
function AppShell() {
  const { message } = AntApp.useApp();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('fk_admin_token');
    localStorage.removeItem('fk_admin_user');
    setUser(null);
    message.success('Signed out successfully');
    navigate('/login');
  };

  if (location.pathname === '/login') {
    return <Login />;
  }

  // Still on a temporary password: the API refuses everything else, so this is the only screen.
  if (user?.mustChangePassword) {
    return (
      <ForcePasswordChange
        email={user.email}
        logo={<FastKeshLogo width={180} center />}
        changePassword={changePassword}
        onDone={() => { setUser({ ...user, mustChangePassword: false }); message.success('Password updated'); }}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <ErrorBoundary>
      <ProtectedRoute>
        <AdminLayout user={user} onLogout={handleLogout}>
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/"                          element={<Dashboard />} />
            <Route path="/agents"                    element={<Agents />} />
            <Route path="/merchants"                 element={<Merchants />} />
            <Route path="/people/kyc"                element={<KycReview />} />
            <Route path="/deposits"                  element={<Transactions />} />
            <Route path="/withdrawals"               element={<Withdrawals />} />
            <Route path="/finance/interest-rates"    element={<AdminInterestSettings />} />
            <Route path="/finance/agent-deposits"    element={<AgentDeposits />} />
            <Route path="/finance/withdrawals"       element={<Withdrawals />} />
            <Route path="/finance/agent-withdrawals" element={<AgentWithdrawalManagement />} />
            <Route path="/operations/transactions"   element={<Transactions />} />
            <Route path="/operations/disputes"       element={<Disputes />} />
            <Route path="/operations/risk-radar"     element={<RiskRadar />} />
            <Route path="/settings/profile"          element={<Profile />} />
            <Route path="/settings/security"         element={<Security />} />
            <Route path="/operations/fx-control"     element={<FxControl />} />
            <Route path="/finance/balances"          element={<Balances />} />
            <Route path="/finance/settlements"        element={<Settlements />} />
            <Route path="/operations/sightings"       element={<Sightings />} />
            <Route path="/operations/payment-rails"   element={<PaymentRails />} />
            <Route path="/operations/reconciliation"  element={<Reconciliation />} />
            <Route path="/people/customers"          element={<Customers />} />
            <Route path="/reports"                   element={<Reports />} />
            <Route path="/settings/team"             element={<Team />} />
            <Route path="/settings/api-keys"         element={<ApiConfig />} />
            <Route path="/settings/webhooks"         element={<WebhookLogs />} />
            <Route path="/settings/support"          element={<Support />} />
            <Route path="/settings/audit"            element={<AuditLogs />} />
            <Route path="/documentation"             element={<Documentation />} />
          </Routes>
          </Suspense>
        </AdminLayout>
      </ProtectedRoute>
    </ErrorBoundary>
  );
}

function ThemedApp() {
  const { resolved } = useFKTheme();
  const location = useLocation();

  if (location.pathname === '/login') {
    return (
      <ConfigProvider locale={enUS} theme={makeAntTheme(resolved)}>
        <AntApp><Login /></AntApp>
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider
      locale={enUS}
      theme={makeAntTheme(resolved)}
      renderEmpty={() => (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No data available"
          style={{ color: 'var(--fk-text-muted)' }}
        />
      )}
    >
      <AntApp>
        <AppShell />
      </AntApp>
    </ConfigProvider>
  );
}

export default function App() {
  const { loading } = useAuth();
  if (loading) return null;

  return (
    <FKThemeProvider>
      <ThemedApp />
    </FKThemeProvider>
  );
}
