import React from 'react';

/** Consistent page title block. Use at the top of every page. */
export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="fk-page-header">
      <div>
        <div className="fk-page-title">{title}</div>
        {subtitle && <div className="fk-page-subtitle">{subtitle}</div>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>{actions}</div>}
    </div>
  );
}
