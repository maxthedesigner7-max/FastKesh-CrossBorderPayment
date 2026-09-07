import React from 'react';
import { Typography, Tag } from 'antd';

const { Text } = Typography;

export const KpiCard = ({ title, value, icon: Icon, iconBg, iconColor, subValue, trend }) => {
  const isPositive = trend && trend.startsWith('+');
  const themeColor = iconColor || (isPositive ? 'var(--fk-success)' : 'var(--fk-danger)');
  const themeBg    = iconBg    || (isPositive ? 'var(--fk-success-soft)' : 'var(--fk-danger-soft)');

  return (
    <div className="fk-kpi-card" style={{ position: 'relative', overflow: 'hidden', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: themeBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon size={14} color={themeColor} />
        </div>
        <span className="fk-kpi-label" style={{ marginBottom: 0 }}>{title}</span>
      </div>
      <div className="fk-kpi-value">{value}</div>
      {(subValue || trend) && (
        <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          {trend && (
            <span style={{ color: themeColor, fontSize: 11, fontWeight: 700, background: themeBg, padding: '2px 6px', borderRadius: 4 }}>
              {trend}
            </span>
          )}
          <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>{subValue}</span>
        </div>
      )}
    </div>
  );
};

export const TerminalBadge = ({ status }) => {
  const map = {
    COMPLETED: { bg: 'var(--fk-success-soft)', color: 'var(--fk-success)' },
    ACTIVE:    { bg: 'var(--fk-success-soft)', color: 'var(--fk-success)' },
    ASSIGNED:  { bg: 'var(--fk-info-soft)',    color: 'var(--fk-info)' },
    PENDING:   { bg: 'var(--fk-warning-soft)', color: 'var(--fk-warning)' },
    FAILED:    { bg: 'var(--fk-danger-soft)',  color: 'var(--fk-danger)' },
    SUSPENDED: { bg: 'var(--fk-danger-soft)',  color: 'var(--fk-danger)' },
  };
  const { bg = 'var(--fk-surface-2)', color = 'var(--fk-text-muted)' } = map[status] || {};
  return (
    <Tag style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 800, border: 'none', padding: '2px 8px', background: bg, color }}>
      {status?.toUpperCase()}
    </Tag>
  );
};

export const MonoId = ({ children, color = 'var(--fk-text-secondary)' }) => (
  <Text style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12, color, fontWeight: 600, background: 'var(--fk-surface-2)', padding: '2px 6px', borderRadius: 4 }}>
    {children}
  </Text>
);

export const StatusBadge = ({ status }) => <TerminalBadge status={status} />;
