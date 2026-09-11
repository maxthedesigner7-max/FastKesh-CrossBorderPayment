import React from 'react';
import ReportsPage from '@fastkesh/shared/ReportsPage.jsx';
import { downloadReport } from '../api';

const REPORTS = [
  { key: 'transactions', name: 'Transaction statement', desc: 'Every payment with the customer amount, FX, fee and the net credited to your balance.' },
  { key: 'settlements', name: 'Settlement statement', desc: 'USDT withdrawals from your balance: amount, address, status and transaction hash.' },
  { key: 'payouts', name: 'Payout register', desc: 'Every payout you sent to a customer, with recipient and status.' },
];

export default function Reports() {
  return <ReportsPage subtitle="Statements for your accounting and reconciliation" reports={REPORTS} onDownload={downloadReport} />;
}
