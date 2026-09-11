import React, { useState } from 'react';
import { App, Button, DatePicker } from 'antd';
import { FileText, Download } from 'lucide-react';
import dayjs from 'dayjs';
import PageHeader from './PageHeader.jsx';

const { RangePicker } = DatePicker;

const PRESETS = [
  { label: 'Last 7 days', value: [dayjs().subtract(6, 'day'), dayjs()] },
  { label: 'Last 30 days', value: [dayjs().subtract(29, 'day'), dayjs()] },
  { label: 'This month', value: [dayjs().startOf('month'), dayjs()] },
  { label: 'Last month', value: [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')] },
  { label: 'Year to date', value: [dayjs().startOf('year'), dayjs()] },
];

/**
 * Reports page shared by the three portals: pick a period, download any of the
 * portal's statements as CSV. `reports` is [{ key, name, desc }];
 * `onDownload(key, fromISO, toISO)` resolves with { filename, rows }.
 */
export default function ReportsPage({ subtitle, reports, onDownload }) {
  const { message } = App.useApp();
  const [range, setRange] = useState(PRESETS[1].value);
  const [busy, setBusy] = useState(null);

  const run = async (r) => {
    const [from, to] = range;
    setBusy(r.key);
    try {
      const res = await onDownload(r.key, from.format('YYYY-MM-DD'), to.format('YYYY-MM-DD'));
      const rows = res?.rows;
      message.success(rows == null ? `${r.name} downloaded`
        : rows === 0 ? `${r.name}: nothing in this period — downloaded an empty file`
        : `${r.name} downloaded (${rows} row${rows === 1 ? '' : 's'})`);
    } catch (e) {
      message.error(e?.message || 'Download failed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fade-in">
      <PageHeader title="Reports" subtitle={subtitle} />

      <div className="fk-card" style={{ padding: '14px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>Period</span>
        <RangePicker
          value={range}
          onChange={(v) => v && v[0] && v[1] && setRange(v)}
          presets={PRESETS}
          allowClear={false}
          disabledDate={(d) => d.isAfter(dayjs(), 'day')}
          format="D MMM YYYY"
        />
        <span style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>Up to one year per download · CSV opens in Excel, Numbers or Google Sheets</span>
      </div>

      <div className="fk-card">
        {reports.map((r, i) => (
          <div key={r.key} style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px',
            borderBottom: i < reports.length - 1 ? '1px solid var(--fk-border-light)' : 'none',
          }}>
            <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--fk-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--fk-text-muted)', flexShrink: 0 }}>
              <FileText size={16} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{r.name}</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)' }}>{r.desc}</div>
            </div>
            <Button icon={<Download size={14} />} onClick={() => run(r)} loading={busy === r.key} disabled={busy != null && busy !== r.key}>
              CSV
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
