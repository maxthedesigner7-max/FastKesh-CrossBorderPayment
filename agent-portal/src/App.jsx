import React from 'react';
import { ConfigProvider, App as AntApp } from 'antd';
import { ErrorBoundary } from '@fastkesh/shared/ErrorBoundary.jsx';
import { FKThemeProvider, useFKTheme } from '@fastkesh/shared/ThemeProvider.jsx';
import enUS from 'antd/locale/en_US';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import './index.css';

import { useAuth } from './context/AuthContext';
import AgentLayout from './components/AgentLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import CustomerDeposits from './pages/CustomerDeposits';
import MerchantWithdrawals from './pages/MerchantWithdrawals';
import AgentDeposits from './pages/AgentDeposits';
import AgentWithdrawals from './pages/AgentWithdrawals';
import Profile from './pages/Profile';
import Security from './pages/Security';
import Earnings from './pages/Earnings';
import Documentation from './pages/Documentation';
import Reports from './pages/Reports';
import Customers from './pages/Customers';
import { makeAntTheme } from './theme';

dayjs.locale('en');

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

  return (
    <ErrorBoundary>
      <ProtectedRoute>
        <AgentLayout user={user} onLogout={handleLogout}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/operations/deposits" element={<CustomerDeposits />} />
            <Route path="/operations/withdrawals" element={<MerchantWithdrawals />} />
            <Route path="/earnings" element={<Earnings />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/deposits" element={<AgentDeposits />} />
            <Route path="/withdrawals" element={<AgentWithdrawals />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/security" element={<Security />} />
            <Route path="/documentation" element={<Documentation />} />
          </Routes>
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
