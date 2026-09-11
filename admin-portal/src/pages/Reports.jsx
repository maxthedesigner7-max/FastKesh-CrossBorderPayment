import React from 'react';
import ReportsPage from '@fastkesh/shared/ReportsPage.jsx';
import { downloadReport } from '../api';

const REPORTS = [
  { key: 'transactions', name: 'Transactions', desc: 'Every payment in the period with merchant, agent, FX, spread and outcome.' },
  { key: 'settlements', name: 'Settlement summary', desc: 'Completed volume per day and corridor, with the spread earned.' },
  { key: 'commissions', name: 'Agent commissions', desc: 'Commission earned per agent over the period.' },
  { key: 'reconciliation', name: 'Bank reconciliation', desc: 'Ingested bank lines and how each was matched to an agent float deposit.' },
];

export default function Reports() {
  return <ReportsPage subtitle="Platform-wide exports for operations, finance and audit" reports={REPORTS} onDownload={downloadReport} />;
}
