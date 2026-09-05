import React from 'react';

/**
 * StatTile — a single KPI. Fully token-driven (light/dark clean).
 * props: label, value, sub, icon (lucide component), accent (css colour token)
 */
export default function StatTile({ label, value, sub, icon: Icon, accent = 'var(--fk-primary)' }) {
  return (
    <div className="fk-stat-tile" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
      <div style={{ minWidth: 0 }}>
        <div className="fk-kpi-label">{label}</div>
        <div className="fk-kpi-value">{value}</div>
        {sub && <div className="fk-kpi-sub">{sub}</div>}
      </div>
      {Icon && (
        <div style={{
          width: 36, height: 36, borderRadius: 9, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'color-mix(in srgb, ' + accent + ' 12%, transparent)',
        }}>
          <Icon size={16} color={accent} />
        </div>
      )}
    </div>
  );
}
