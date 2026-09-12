import { createApiClient, createDownloader, toQuery } from '@fastkesh/shared/api.js';

const api = createApiClient('fk_merchant_token');

export const login = (email, password, mfaCode = null) => 
  api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password, mfaCode, requiredRole: 'MERCHANT' }) });

export const getMe = () => api('/api/auth/me');

export const getBalances = () => api('/api/merchant/balances');
export const getCustomers = (params) => api(`/api/merchant/customers${toQuery(params)}`);

// Crypto settlement (withdraw USD balance as USDT)
export const getSettlementBalance = () => api('/api/merchant/settlement-balance');
export const getCryptoSettlements = (params) => api(`/api/merchant/crypto-settlements${toQuery(params)}`);
export const requestSettlement = (data) => api('/api/merchant/crypto-settlements', { method: 'POST', body: JSON.stringify(data) });
export const updateSettlementConfig = (data) => api('/api/merchant/crypto-settlements/config', { method: 'PUT', body: JSON.stringify(data) });

export const getDashboard = () => api('/api/merchant/dashboard');
export const getAnalytics = () => api('/api/merchant/analytics');
export const getForecast  = () => api('/api/merchant/analytics/forecast');

// Finance — Withdrawals (Merchant)
export const getWithdrawals    = (params) => api(`/api/merchant/withdrawals${toQuery(params)}`);
export const requestWithdrawal = (data) => api('/api/merchant/withdrawals', { method: 'POST', body: JSON.stringify(data) });


export const getDisputes = (params) => api(`/api/merchant/disputes${toQuery(params)}`);
export const getWebhookLogs = (params) => api(`/api/merchant/webhooks/logs${toQuery(params)}`);
export const createDispute = (data) => api('/api/merchant/disputes', { method: 'POST', body: JSON.stringify(data) });

export const getTransactions = (params) => api(`/api/merchant/transactions${toQuery(params)}`);
export const createPayment   = (data) => api('/api/merchant/transactions/initiate', { method: 'POST', body: JSON.stringify(data) });

// API Config APIs (Merchant)
export const getMerchantApiConfig = () => api('/api/merchant/api-config');
export const regenerateMerchantApiKey = () => api('/api/merchant/api-key/regenerate', { method: 'POST' });
export const updateMerchantWebhook = (data) => api('/api/merchant/webhook', { method: 'POST', body: JSON.stringify(data) });
export const updateMerchantSecurityIps = (data) => api('/api/merchant/security/ips', { method: 'POST', body: JSON.stringify(data) });
export const toggleSandboxMode = () => api('/api/merchant/sandbox/toggle', { method: 'POST' });
export const fireTestWebhook = () => api('/api/merchant/fire-test-webhook', { method: 'POST' });

// Profile & Security (Unified)
export const getProfile = () => api('/api/user/profile');
export const updateProfile = (data) => api('/api/user/profile', { method: 'PUT', body: JSON.stringify(data) });
export const changePassword = (data) => api('/api/user/security/change-password', { method: 'POST', body: JSON.stringify(data) });

// Unified Security & Auth APIs
export const getSessions = () => api('/api/user/sessions');
export const getActiveSessions = getSessions;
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
export const getKyc       = () => api('/api/merchant/kyc');
export const saveKyc      = (data) => api('/api/merchant/kyc', { method: 'PUT', body: JSON.stringify(data) });
export const submitKyc    = () => api('/api/merchant/kyc/submit', { method: 'POST' });
export const uploadKycDoc = (type, file) => {
  const fd = new FormData();
  fd.append('type', type);
  fd.append('file', file);
  return api('/api/merchant/kyc/documents', { method: 'POST', body: fd }, true);
};
export const deleteKycDoc = (id) => api(`/api/merchant/kyc/documents/${id}`, { method: 'DELETE' });

// CSV statements (Reports page). from / to: inclusive YYYY-MM-DD.
const download = createDownloader('fk_merchant_token');
export const downloadReport = (type, from, to) =>
  download(`/api/merchant/reports/${type}?from=${from}&to=${to}`, `fastkesh-${type}.csv`);
