import React from 'react';

/**
 * KpiCard — label + value on the left, a tinted icon chip on the right.
 * Token-driven; light/dark clean. Shared by the admin list pages.
 *
 * props: title, value, icon (lucide component), iconBg (css colour), iconColor (css colour)
 */
export default function KpiCard({ title, value, icon: Icon, iconBg, iconColor = 'var(--fk-primary)' }) {
  return (
    <div className="fk-card" style={{ padding: 20, height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, marginBottom: 4 }}>{title}</div>
          <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>{value}</div>
        </div>
        {Icon && (
          <div style={{
            width: 42, height: 42, borderRadius: 10, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: iconBg || `color-mix(in srgb, ${iconColor} 12%, transparent)`,
          }}>
            <Icon size={20} color={iconColor} />
          </div>
        )}
      </div>
    </div>
  );
}
