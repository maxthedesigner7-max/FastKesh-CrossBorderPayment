import React, { useState } from 'react';
import { App, Button, Tag } from 'antd';
import { FileText, Download, Clock } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import { downloadTxnReport } from '../api';

const REPORTS = [
  { key: 'txns', name: 'Transactions', desc: 'Every transaction with FX, spread and state.', ready: true },
  { key: 'settlements', name: 'Settlement summary', desc: 'Daily settled volume per corridor.', ready: false },
  { key: 'commissions', name: 'Agent commissions', desc: 'Earned commission per agent, per period.', ready: false },
  { key: 'reconciliation', name: 'Bank reconciliation', desc: 'Ingested bank statements matched to deposits.', ready: false },
];

export default function Reports() {
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try { await downloadTxnReport(); message.success('Report downloaded'); }
    catch (e) { message.error(e.message || 'Download failed'); }
    finally { setBusy(false); }
  };

  return (
    <div className="fade-in">
      <PageHeader title="Reports" subtitle="Generate and download operational reports" />
      <div className="fk-card">
        {REPORTS.map((r, i) => (
          <div key={r.key} style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px',
            borderBottom: i < REPORTS.length - 1 ? '1px solid var(--fk-border-light)' : 'none',
          }}>
            <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--fk-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--fk-text-muted)' }}>
              <FileText size={16} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{r.name}</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{r.desc}</div>
            </div>
            {r.ready ? (
              <Button icon={<Download size={14} />} onClick={run} loading={busy}>CSV</Button>
            ) : (
              <Tag icon={<Clock size={11} />} style={{ color: 'var(--fk-text-muted)', background: 'var(--fk-surface-2)' }}>Soon</Tag>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
