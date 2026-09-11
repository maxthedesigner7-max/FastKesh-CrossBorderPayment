import { createApiClient, createDownloader, toQuery } from '@fastkesh/shared/api.js';

export const api = createApiClient('fk_admin_token');

export const login = (email, password, mfaCode = null) => 
  api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password, mfaCode, requiredRole: 'SUPER_ADMIN' }) });

export const getMe = () => api('/api/auth/me');

// Crypto settlements + sightings monitor
export const getSettlements       = (params) => api(`/api/admin/settlements${toQuery(params)}`);
export const getSettlementMode    = () => api('/api/admin/settlements/mode');
export const approveSettlement    = (id) => api(`/api/admin/settlements/${id}/approve`, { method: 'POST' });
export const rejectSettlement     = (id, reason) => api(`/api/admin/settlements/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });
export const markSettlementPaid   = (id, txHash) => api(`/api/admin/settlements/${id}/mark-paid`, { method: 'POST', body: JSON.stringify({ txHash }) });
export const getSightings         = (params) => api(`/api/admin/sightings${toQuery(params)}`);
export const getSightingStats     = () => api('/api/admin/sightings/stats');
export const getObservability     = () => api('/api/admin/observability');
export const getPaymentRails      = () => api('/api/admin/payment-rails');

// New nav sections
export const getBalances        = () => api('/api/admin/balances');
export const getBalanceLedger   = (params) => api(`/api/admin/balances/ledger${toQuery(params)}`);
export const getCustomers       = (params) => api(`/api/admin/customers${toQuery(params)}`);
export const getUsers           = () => api('/api/admin/users');
export const updateUser         = (id, data) => api(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const resetUserPassword  = (id) => api(`/api/admin/users/${id}/reset-password`, { method: 'POST' });

export const getDashboard    = () => api('/api/admin/dashboard');
export const getAgents       = (params) => api(`/api/admin/agents${toQuery(params)}`);
export const getAgentOptions = () => api('/api/admin/agents/options');
export const getAgent        = (id) => api(`/api/admin/agents/${id}`);
export const createAgent     = (data) => api('/api/admin/agents', { method: 'POST', body: JSON.stringify(data) });
export const updateAgent     = (id, data) => api(`/api/admin/agents/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const activateAgent   = (id) => api(`/api/admin/agents/${id}/activate`, { method: 'POST' });
export const suspendAgent    = (id) => api(`/api/admin/agents/${id}/suspend`, { method: 'POST' });
export const resetAgentPassword = (id) => api(`/api/admin/agents/${id}/reset-password`, { method: 'POST' });
export const getAgentLedger  = (id) => api(`/api/admin/agents/${id}/ledger`);
export const getAgentDevices = (id) => api(`/api/admin/agents/${id}/devices`);
export const revokeAgentDevice = (id, deviceId) => api(`/api/admin/agents/${id}/devices/${deviceId}/revoke`, { method: 'POST' });

export const getMerchants    = (params) => api(`/api/admin/merchants${toQuery(params)}`);
export const getMerchant     = (id) => api(`/api/admin/merchants/${id}`);
export const createMerchant  = (data) => api('/api/admin/merchants', { method: 'POST', body: JSON.stringify(data) });
export const updateMerchant  = (id, data) => api(`/api/admin/merchants/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const activateMerchant = (id) => api(`/api/admin/merchants/${id}/activate`, { method: 'POST' });
export const resetMerchantPassword = (id) => api(`/api/admin/merchants/${id}/reset-password`, { method: 'POST' });
export const approveKyc      = (id) => api(`/api/admin/merchants/${id}/approve-kyc`, { method: 'POST' });
export const suspendMerchant = (id) => api(`/api/admin/merchants/${id}/suspend`, { method: 'POST' });
export const getPlatformWebhooks = () => api('/api/admin/platform-webhooks');
export const createPlatformWebhook = (data) => api('/api/admin/platform-webhooks', { method: 'POST', body: JSON.stringify(data) });
export const updatePlatformWebhook = (id, data) => api(`/api/admin/platform-webhooks/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deletePlatformWebhook = (id) => api(`/api/admin/platform-webhooks/${id}`, { method: 'DELETE' });
export const regenApiKey     = (id) => api(`/api/admin/merchants/${id}/regenerate-key`, { method: 'POST' });
export const updateWebhookUrl = (id, webhookUrl) => api(`/api/admin/merchants/${id}/webhook`, { method: 'PUT', body: JSON.stringify({ webhookUrl }) });

// Finance — Deposits (Agent)
export const getDeposits     = (params) => api(`/api/admin/finance/deposits${toQuery(params)}`);
export const approveDeposit  = (id) => api(`/api/admin/finance/deposits/${id}/approve`, { method: 'POST' });
export const rejectDeposit   = (id, reason) => api(`/api/admin/finance/deposits/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });

// Finance — Withdrawals (Agent)
export const getAllAgentWithdrawals = (params) => api(`/api/admin/finance/agent-withdrawals${toQuery(params)}`);
export const approveAgentWithdrawal = (id) => api(`/api/admin/finance/agent-withdrawals/${id}/approve`, { method: 'POST' });
export const completeAgentWithdrawal = (id) => api(`/api/admin/finance/agent-withdrawals/${id}/complete`, { method: 'POST' });
export const rejectAgentWithdrawal = (id, reason) => api(`/api/admin/finance/agent-withdrawals/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });

// Finance — Withdrawals (Merchant)
export const getWithdrawals    = (params) => api(`/api/admin/finance/withdrawals${toQuery(params)}`);
export const approveWithdrawal = (id) => api(`/api/admin/finance/withdrawals/${id}/approve`, { method: 'POST' });
export const completeWithdrawal = (id) => api(`/api/admin/finance/withdrawals/${id}/complete`, { method: 'POST' });
export const rejectWithdrawal  = (id, reason) => api(`/api/admin/finance/withdrawals/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });

export const getWebhookLogs = (params) => api(`/api/admin/webhook-deliveries${toQuery(params)}`);
export const redeliverWebhook = (id) => api(`/api/admin/webhook-deliveries/${id}/retry`, { method: 'POST' });
export const getAdminDisputes = (params) => api(`/api/admin/finance/disputes${toQuery(params)}`);
export const resolveDispute = (id, data) => api(`/api/admin/finance/disputes/${id}/resolve`, { method: 'POST', body: JSON.stringify(data) });

export const getFxRates      = () => api('/api/admin/fx-rates');
export const updateFxRate    = (currency, data) => api(`/api/admin/fx-rates/${currency}`, { method: 'PUT', body: JSON.stringify(data) });

export const getTransactions = (params) => api(`/api/admin/transactions${toQuery(params)}`);
export const verifyTransaction = (id) => api(`/api/admin/transactions/${id}/verify`, { method: 'POST' });
export const completeTransaction = (id) => api(`/api/admin/transactions/${id}/complete`, { method: 'POST' });
export const getAgentStats   = () => api('/api/admin/agents/stats');
export const getAuditLogs    = (params) => api(`/api/admin/audit${toQuery(params)}`);
export const globalSearch    = (q) => api(`/api/admin/search?q=${encodeURIComponent(q)}`);

export const uploadBankStatement = (formData) => api('/api/admin/reconciliation/upload', {
  method: 'POST',
  body: formData,
  headers: {}
}, true);
export const getReconciliationPending = () => api('/api/admin/reconciliation/pending');
export const assignReconciliationDeposit = (id, agentId) => api(`/api/admin/reconciliation/${id}/assign`, { method: 'POST', body: JSON.stringify({ agentId }) });
export const dismissReconciliationDeposit = (id, reason) => api(`/api/admin/reconciliation/${id}/dismiss`, { method: 'POST', body: JSON.stringify({ reason }) });

// Security & Auth APIs
export const getActiveSessions = () => api('/api/user/sessions');
export const revokeSession    = (id) => api(`/api/user/sessions/${id}/revoke`, { method: 'POST' });
export const setupMfa = () => api('/api/user/mfa/setup', { method: 'POST' });
export const verifyMfa = (code) => api('/api/user/mfa/verify', { method: 'POST', body: JSON.stringify({ code }) });
export const disableMfa = (code) => api('/api/user/mfa/disable', { method: 'POST', body: JSON.stringify({ code }) });

// API Config APIs
export const getApiKeys = () => api('/api/admin/api-keys');
export const createApiKey = (data) => api('/api/admin/api-keys', { method: 'POST', body: JSON.stringify(data) });
export const revokeApiKey = (id) => api(`/api/admin/api-keys/${id}`, { method: 'DELETE' });

// Settings — Profile
export const getAdminLogs = (params) => api(`/api/admin/logs${toQuery(params)}`);
export const getMerchantWebhookLogs = (id, params) => api(`/api/admin/webhook-deliveries/merchant/${id}${toQuery(params)}`);
export const getProfile    = () => api('/api/user/profile');
export const updateProfile = (data) => api('/api/user/profile', { method: 'PUT', body: JSON.stringify(data) });

// Settings — Security
export const changePassword  = (data) => api('/api/user/security/change-password', { method: 'POST', body: JSON.stringify(data) });


export const getRiskAlerts = () => api('/api/admin/risk/alerts');

// Interest & Rates APIs
export const getMerchantRates = () => api('/api/admin/interest/merchants');
export const updateMerchantRates = (id, data) => api(`/api/admin/interest/merchants/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const getAgentRates = () => api('/api/admin/interest/agents');
export const updateAgentRates = (id, data) => api(`/api/admin/interest/agents/${id}`, { method: 'PUT', body: JSON.stringify(data) });
// Maker-checker: rate changes are proposed, then approved/rejected here.
export const getInterestApprovals = () => api('/api/admin/interest/approvals');
export const approveInterestChange = (id) => api(`/api/admin/interest/approvals/${id}/approve`, { method: 'POST' });
export const rejectInterestChange = (id, reason) => api(`/api/admin/interest/approvals/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });
// Per-merchant corridor rate overrides
export const getMerchantCorridorRates = (id) => api(`/api/admin/interest/merchants/${id}/corridors`);
export const proposeCorridorRate = (id, data) => api(`/api/admin/interest/merchants/${id}/corridors`, { method: 'POST', body: JSON.stringify(data) });
export const deleteCorridorRate = (rateId) => api(`/api/admin/interest/corridors/${rateId}`, { method: 'DELETE' });

export const getNotifications = () => api('/api/notifications');
export const getUnreadCount = () => api('/api/notifications/unread-count');
export const markAsRead = (id) => api(`/api/notifications/${id}/read`, { method: 'POST' });
export const markAllAsRead = () => api('/api/notifications/read-all', { method: 'POST' });
export const markNotificationRead = (id) => api(`/api/notifications/${id}/read`, { method: 'POST' });

// Support System
export const getTickets = (params) => api(`/api/admin/support/tickets${toQuery(params)}`);
export const getTicket = (id) => api(`/api/admin/support/tickets/${id}`);
export const replyTicket = (id, message) => api(`/api/admin/support/tickets/${id}/responses`, { method: 'POST', body: JSON.stringify({ message }) });
export const updateTicketStatus = (id, status) => api(`/api/admin/support/tickets/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });

// ── KYC / KYB review queue ─────────────────────────────────
export const getKycApplications = (params) => api(`/api/admin/kyc${toQuery(params)}`);
export const getKycStats        = () => api('/api/admin/kyc/stats');
export const getKycApplication  = (id) => api(`/api/admin/kyc/${id}`);
export const decideKyc          = (id, body) => api(`/api/admin/kyc/${id}/decision`, { method: 'POST', body: JSON.stringify(body) });
export const openKycDocument    = async (id, docId) => {
  const BASE = import.meta.env.VITE_API_BASE_URL || '';
  const token = localStorage.getItem('fk_admin_token');
  const res = await fetch(`${BASE}/api/admin/kyc/${id}/documents/${docId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Could not load the document');
  const url = URL.createObjectURL(await res.blob());
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

// CSV statements (Reports page). from / to: inclusive YYYY-MM-DD.
const download = createDownloader('fk_admin_token');
export const downloadReport = (type, from, to) =>
  download(`/api/admin/reports/${type}?from=${from}&to=${to}`, `fastkesh-${type}.csv`);
