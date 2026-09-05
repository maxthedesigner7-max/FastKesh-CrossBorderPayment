import React from 'react';
import { ConfigProvider, App as AntApp } from 'antd';
import { ErrorBoundary } from '@fastkesh/shared/ErrorBoundary.jsx';
import { FKThemeProvider, useFKTheme } from '@fastkesh/shared/ThemeProvider.jsx';
import enUS from 'antd/locale/en_US';
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import './index.css';

import { useAuth } from './context/AuthContext';
import MerchantLayout from './components/MerchantLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Transactions from './pages/Transactions';
import Withdrawals from './pages/Withdrawals';
import Deposits from './pages/Deposits';
import Settlements from './pages/Settlements';
import Profile from './pages/Profile';
import Security from './pages/Security';
import Disputes from './pages/Disputes';
import Checkout from './pages/Checkout';
import ApiConfig from './pages/ApiConfig';
import WebhookLogs from './pages/WebhookLogs';
import Documentation from './pages/Documentation';
import Balances from './pages/Balances';
import Reports from './pages/Reports';
import Customers from './pages/Customers';
import { makeAntTheme } from './theme';

dayjs.locale('en');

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

  return (
    <Routes>
      <Route path="/pay/:token" element={<Checkout />} />
      <Route path="/login" element={<Login />} />
      <Route path="/*" element={
        <ErrorBoundary>
          <ProtectedRoute>
            <MerchantLayout user={user} onLogout={handleLogout}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/deposits" element={<Deposits />} />
                <Route path="/withdrawals" element={<Withdrawals />} />
                <Route path="/settlements" element={<Settlements />} />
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
