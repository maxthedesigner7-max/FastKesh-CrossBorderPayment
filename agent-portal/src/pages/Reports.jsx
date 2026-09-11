import React from 'react';
import ReportsPage from '@fastkesh/shared/ReportsPage.jsx';
import { downloadReport } from '../api';

const REPORTS = [
  { key: 'commissions', name: 'Commission statement', desc: 'Commission you earned, per transaction.' },
  { key: 'float-ledger', name: 'Float ledger', desc: 'Every credit and debit on your float, with the running balance.' },
  { key: 'activity', name: 'Activity report', desc: 'Customer deposits you received and payouts you delivered.' },
];

export default function Reports() {
  return <ReportsPage subtitle="Statements of your float, commission and activity" reports={REPORTS} onDownload={downloadReport} />;
}
