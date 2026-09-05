import React from 'react';
import { ConfigProvider, App as AntApp, Empty } from 'antd';
import { ErrorBoundary } from '@fastkesh/shared/ErrorBoundary.jsx';
import { FKThemeProvider, useFKTheme } from '@fastkesh/shared/ThemeProvider.jsx';
import enUS from 'antd/locale/en_US';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import './index.css';

import { useAuth } from './context/AuthContext';
import AdminLayout from './components/AdminLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Agents from './pages/Agents';
import Merchants from './pages/Merchants';
import FxControl from './pages/FxControl';
import Disputes from './pages/Disputes';
import Transactions from './pages/Transactions';
import UserDeposits from './pages/UserDeposits';
import Profile from './pages/Profile';
import Security from './pages/Security';
import ApiConfig from './pages/ApiConfig';
import Withdrawals from './pages/Withdrawals';
import AgentDeposits from './pages/AgentDeposits';
import AgentWithdrawalManagement from './pages/AgentWithdrawalManagement';
import AuditLogs from './pages/AuditLogs';
import WebhookLogs from './pages/WebhookLogs';
import Support from './pages/Support';
import RiskRadar from './pages/RiskRadar';
import Documentation from './pages/Documentation';
import AdminInterestSettings from './pages/AdminInterestSettings';
import Balances from './pages/Balances';
import Reports from './pages/Reports';
import Customers from './pages/Customers';
import Team from './pages/Team';

import { makeAntTheme } from './theme';

dayjs.locale('en');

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

  return (
    <ErrorBoundary>
      <ProtectedRoute>
        <AdminLayout user={user} onLogout={handleLogout}>
          <Routes>
            <Route path="/"                          element={<Dashboard />} />
            <Route path="/agents"                    element={<Agents />} />
            <Route path="/merchants"                 element={<Merchants />} />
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
            <Route path="/people/customers"          element={<Customers />} />
            <Route path="/reports"                   element={<Reports />} />
            <Route path="/settings/team"             element={<Team />} />
            <Route path="/settings/api-keys"         element={<ApiConfig />} />
            <Route path="/settings/webhooks"         element={<WebhookLogs />} />
            <Route path="/settings/support"          element={<Support />} />
            <Route path="/settings/audit"            element={<AuditLogs />} />
            <Route path="/documentation"             element={<Documentation />} />
          </Routes>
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
