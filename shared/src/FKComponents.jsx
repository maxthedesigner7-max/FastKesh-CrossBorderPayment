import React from 'react';
import { Typography, Tag } from 'antd';

const { Text } = Typography;

export const KpiCard = ({ title, value, icon: Icon, iconBg, iconColor, subValue, trend }) => {
  const isPositive = trend && trend.startsWith('+');
  const themeColor = iconColor || (isPositive ? '#10b981' : '#ef4444');
  const themeBg    = iconBg    || (isPositive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)');

  const charSum   = title.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const sparklineD = `M0,30 L15,${15 + (charSum % 10)} L35,${10 + (charSum % 15)} L60,${20 + (charSum % 5)} L85,${5 + (charSum % 8)} L100,0`;

  return (
    <div className="fk-kpi-card" style={{
      padding: '20px', background: '#fff', borderRadius: '16px',
      border: '1px solid var(--fk-border)', position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: themeBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={14} color={themeColor} />
        </div>
        <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {title}
        </span>
      </div>
      <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>
        {value}
      </div>
      {(subValue || trend) && (
        <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
          {trend && (
            <span style={{ color: themeColor, fontSize: 11, fontWeight: 800, background: themeBg, padding: '2px 6px', borderRadius: 4 }}>
              {trend}
            </span>
          )}
          <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>{subValue}</span>
        </div>
      )}
      {trend && (
        <svg style={{ position: 'absolute', bottom: 0, right: 0, width: '45%', height: '45%', opacity: 0.15 }} viewBox="0 0 100 30" preserveAspectRatio="none">
          <path d={sparklineD} fill="none" stroke={themeColor} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
};

export const TerminalBadge = ({ status }) => {
  const map = {
    COMPLETED: { bg: '#dcfce7', color: '#15803d' },
    ASSIGNED:  { bg: '#dbeafe', color: '#1d4ed8' },
    FAILED:    { bg: '#fee2e2', color: '#b91c1c' },
  };
  const { bg = '#f1f5f9', color = '#64748b' } = map[status] || {};
  return (
    <Tag style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 800, border: 'none', padding: '2px 8px', background: bg, color }}>
      {status?.toUpperCase()}
    </Tag>
  );
};

export const MonoId = ({ children, color = '#64748b' }) => (
  <Text style={{ fontFamily: 'var(--fk-font-mono)', fontSize: 12, color, fontWeight: 600, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>
    {children}
  </Text>
);

export const StatusBadge = ({ status }) => <TerminalBadge status={status} />;
