import React, { lazy, Suspense } from 'react';
import { ConfigProvider, App as AntApp, Spin } from 'antd';
import { ErrorBoundary } from '@fastkesh/shared/ErrorBoundary.jsx';
import { FKThemeProvider, useFKTheme } from '@fastkesh/shared/ThemeProvider.jsx';
import enUS from 'antd/locale/en_US';
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import './index.css';

import ForcePasswordChange from '@fastkesh/shared/ForcePasswordChange.jsx';
import FastKeshLogo from './components/FastKeshLogo';
import { changePassword } from './api';
import { useAuth } from './context/AuthContext';
import MerchantLayout from './components/MerchantLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';

// Route-level code-splitting: everything past the landing view loads on demand.
const Withdrawals = lazy(() => import('./pages/Withdrawals'));
const Deposits = lazy(() => import('./pages/Deposits'));
const Payments = lazy(() => import('./pages/Payments'));
const Profile = lazy(() => import('./pages/Profile'));
const Security = lazy(() => import('./pages/Security'));
const Verification = lazy(() => import('./pages/Verification'));
const Disputes = lazy(() => import('./pages/Disputes'));
const ApiConfig = lazy(() => import('./pages/ApiConfig'));
const WebhookLogs = lazy(() => import('./pages/WebhookLogs'));
const Documentation = lazy(() => import('./pages/Documentation'));
const Balances = lazy(() => import('./pages/Balances'));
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
  const token = localStorage.getItem('fk_merchant_token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

/** Rendered inside <AntApp> so AntApp.useApp() gets the correct theme context. */
function AppShell() {
  const { message } = AntApp.useApp();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('fk_merchant_token');
    localStorage.removeItem('fk_merchant_user');
    setUser(null);
    message.success('Logged out successfully');
    navigate('/login');
  };

  // Still on a temporary password: the API refuses everything else, so this is the only screen.
  const passwordGate = user?.mustChangePassword ? (
    <ForcePasswordChange
      email={user.email}
      logo={<FastKeshLogo width={180} center />}
      changePassword={changePassword}
      onDone={() => { setUser({ ...user, mustChangePassword: false }); message.success('Password updated'); }}
      onLogout={handleLogout}
    />
  ) : null;

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/*" element={passwordGate ? <ProtectedRoute>{passwordGate}</ProtectedRoute> :
        <ErrorBoundary>
          <ProtectedRoute>
            <MerchantLayout user={user} onLogout={handleLogout}>
              <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/verification" element={<Verification />} />
                <Route path="/payments" element={<Payments />} />
                <Route path="/deposits" element={<Deposits />} />
                <Route path="/withdrawals" element={<Withdrawals />} />
                <Route path="/balances" element={<Balances />} />
                <Route path="/customers" element={<Customers />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings/profile" element={<Profile />} />
                <Route path="/settings/security" element={<Security />} />
                <Route path="/settings/api" element={<ApiConfig />} />
                <Route path="/settings/webhooks" element={<WebhookLogs />} />
                <Route path="/disputes" element={<Disputes />} />
                <Route path="/documentation" element={<Documentation />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
            </MerchantLayout>
          </ProtectedRoute>
        </ErrorBoundary>
      } />
    </Routes>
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
