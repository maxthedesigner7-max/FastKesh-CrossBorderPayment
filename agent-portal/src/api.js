import { createApiClient, createDownloader, toQuery } from '@fastkesh/shared/api.js';

const api = createApiClient('fk_agent_token');

export const login = (email, password, mfaCode = null) => 
  api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password, mfaCode, requiredRole: 'AGENT' }) });

export const getMe = () => api('/api/auth/me');

export const getBalances = () => api('/api/agent/balances');
export const getCustomers = (params) => api(`/api/agent/customers${toQuery(params)}`);

export const getAgentDashboard = () => api('/api/agent/dashboard');
export const getCommissionHistory = (params) => api(`/api/agent/commissions${toQuery(params)}`);
export const getTransactions = (params) => api(`/api/agent/transactions${toQuery(params)}`);
export const getEarnings = (params) => api(`/api/agent/earnings${toQuery(params)}`);
export const getForecast = () => api('/api/agent/analytics/forecast');

export const verifyTransaction = (id, data = {}) => api(`/api/agent/transactions/${id}/verify`, { method: 'POST', body: JSON.stringify(data) });

// SMS-forwarder device tokens
export const getForwarderDevices   = () => api('/api/agent/devices');
export const createForwarderDevice = (label) => api('/api/agent/devices', { method: 'POST', body: JSON.stringify({ label }) });
export const revokeForwarderDevice = (id) => api(`/api/agent/devices/${id}/revoke`, { method: 'POST' });

// Finance — Deposits (Agent Top-ups)
export const getDeposits = (params) => api(`/api/agent/finance/deposits${toQuery(params)}`);
export const submitDepositRequest = (data) => api('/api/agent/finance/deposits', { method: 'POST', body: JSON.stringify(data) });

// Finance — Withdrawals (Agent Withdrawals)
export const getWithdrawals = (params) => api(`/api/agent/finance/withdrawals${toQuery(params)}`);
export const submitWithdrawalRequest = (data) => api('/api/agent/finance/withdrawals', { method: 'POST', body: JSON.stringify(data) });
export const getMerchantWithdrawals = (params) => api(`/api/agent/merchant-withdrawals${toQuery(params)}`);

// Settings — Profile (Note: Assuming agents update their own profile via agent endpoint, else admin profile might conflict. Let's use /api/agent/settings/profile if it exists, but the user is authenticated via role. Let's leave it as /api/agent/settings/profile for now, or auth/me)
// Since there's no dedicated agent profile update endpoint mentioned in the previous list, we'll keep getMe for profile data and potentially a PUT if needed.
export const getProfile = () => api('/api/user/profile');
export const updateProfile = (data) => api('/api/user/profile', { method: 'PUT', body: JSON.stringify(data) });

// Settings — Security
export const changePassword  = (data) => api('/api/user/security/change-password', { method: 'POST', body: JSON.stringify(data) });
// Unified Security & Auth APIs
export const getSessions = () => api('/api/user/sessions');
export const revokeSession = (id) => api(`/api/user/sessions/${id}/revoke`, { method: 'POST' });
export const setupMfa = () => api('/api/user/mfa/setup', { method: 'POST' });
export const verifyMfa = (code) => api('/api/user/mfa/verify', { method: 'POST', body: JSON.stringify({ code }) });
export const disableMfa = (code) => api('/api/user/mfa/disable', { method: 'POST', body: JSON.stringify({ code }) });

// Notifications
export const getNotifications = () => api('/api/notifications');
export const getUnreadCount = () => api('/api/notifications/unread-count');
export const markAsRead = (id) => api(`/api/notifications/${id}/read`, { method: 'POST' });
export const markAllAsRead = () => api('/api/notifications/read-all', { method: 'POST' });

// ── KYC / KYB verification application ──────────────────────
export const getKyc       = () => api('/api/agent/kyc');
export const saveKyc      = (data) => api('/api/agent/kyc', { method: 'PUT', body: JSON.stringify(data) });
export const submitKyc    = () => api('/api/agent/kyc/submit', { method: 'POST' });
export const uploadKycDoc = (type, file) => {
  const fd = new FormData();
  fd.append('type', type);
  fd.append('file', file);
  return api('/api/agent/kyc/documents', { method: 'POST', body: fd }, true);
};
export const deleteKycDoc = (id) => api(`/api/agent/kyc/documents/${id}`, { method: 'DELETE' });

// CSV statements (Reports page). from / to: inclusive YYYY-MM-DD.
const download = createDownloader('fk_agent_token');
export const downloadReport = (type, from, to) =>
  download(`/api/agent/reports/${type}?from=${from}&to=${to}`, `fastkesh-${type}.csv`);
