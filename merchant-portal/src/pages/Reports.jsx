import React from 'react';
import { Tag } from 'antd';
import { FileText, Clock } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';

const REPORTS = [
  { name: 'Transaction statement', desc: 'All your payments with FX and fees for a period.' },
  { name: 'Settlement statement', desc: 'What was settled to your USD balance, and when.' },
  { name: 'Payout register', desc: 'Every payout you initiated, with status and recipient.' },
];

export default function Reports() {
  return (
    <div className="fade-in">
      <PageHeader title="Reports" subtitle="Downloadable statements for accounting & reconciliation" />
      <div className="fk-card">
        {REPORTS.map((r, i) => (
          <div key={r.name} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', borderBottom: i < REPORTS.length - 1 ? '1px solid var(--fk-border-light)' : 'none' }}>
            <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--fk-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--fk-text-muted)' }}><FileText size={16} /></div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{r.name}</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{r.desc}</div>
            </div>
            <Tag icon={<Clock size={11} />} style={{ color: 'var(--fk-text-muted)', background: 'var(--fk-surface-2)' }}>Soon</Tag>
          </div>
        ))}
      </div>
    </div>
  );
}
