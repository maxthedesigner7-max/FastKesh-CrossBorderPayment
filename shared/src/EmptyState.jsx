import React from 'react';
import { Inbox } from 'lucide-react';

/** Consistent empty / no-data state. props: icon, title, hint, action */
export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', hint, action }) {
  return (
    <div className="fk-empty">
      <div className="fk-empty-icon"><Icon size={20} /></div>
      <div className="fk-empty-title">{title}</div>
      {hint && <div className="fk-empty-hint">{hint}</div>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
