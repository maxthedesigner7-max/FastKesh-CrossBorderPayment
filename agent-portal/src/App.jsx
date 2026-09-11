import React, { lazy, Suspense } from 'react';
import { ConfigProvider, App as AntApp, Spin } from 'antd';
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
import AgentLayout from './components/AgentLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';

// Route-level code-splitting: everything past the landing view loads on demand.
const CustomerDeposits = lazy(() => import('./pages/CustomerDeposits'));
const MerchantWithdrawals = lazy(() => import('./pages/MerchantWithdrawals'));
const AgentDeposits = lazy(() => import('./pages/AgentDeposits'));
const AgentWithdrawals = lazy(() => import('./pages/AgentWithdrawals'));
const Profile = lazy(() => import('./pages/Profile'));
const Security = lazy(() => import('./pages/Security'));
const Verification = lazy(() => import('./pages/Verification'));
const Earnings = lazy(() => import('./pages/Earnings'));
const Forwarder = lazy(() => import('./pages/Forwarder'));
const Documentation = lazy(() => import('./pages/Documentation'));
const Reports = lazy(() => import('./pages/Reports'));
const Customers = lazy(() => import('./pages/Customers'));
import { makeAntTheme } from './theme';

dayjs.locale('en');

const RouteFallback = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 240 }}>
    <Spin size="large" />
  </div>
);

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('fk_agent_token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

/** Rendered inside <AntApp> so AntApp.useApp() gets the correct theme context. */
function AppShell() {
  const { message } = AntApp.useApp();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('fk_agent_token');
    localStorage.removeItem('fk_agent_user');
    setUser(null);
    message.success('Logged out successfully');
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
        <AgentLayout user={user} onLogout={handleLogout}>
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/verification" element={<Verification />} />
            <Route path="/operations/deposits" element={<CustomerDeposits />} />
            <Route path="/operations/withdrawals" element={<MerchantWithdrawals />} />
            <Route path="/earnings" element={<Earnings />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/deposits" element={<AgentDeposits />} />
            <Route path="/withdrawals" element={<AgentWithdrawals />} />
            <Route path="/forwarder" element={<Forwarder />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/security" element={<Security />} />
            <Route path="/documentation" element={<Documentation />} />
          </Routes>
          </Suspense>
        </AgentLayout>
      </ProtectedRoute>
    </ErrorBoundary>
  );
}

function ThemedApp() {
  const { resolved } = useFKTheme();
  return (
    <ConfigProvider theme={makeAntTheme(resolved)} locale={enUS}>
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
