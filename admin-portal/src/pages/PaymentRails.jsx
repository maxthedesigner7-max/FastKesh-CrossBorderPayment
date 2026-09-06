import React, { useCallback, useEffect, useState } from 'react';
import { Row, Col, Tag, Button, Alert, Tooltip } from 'antd';
import { RefreshCw, Activity, Clock, CheckCircle2, XCircle } from 'lucide-react';
import PageHeader from '@fastkesh/shared/PageHeader.jsx';
import { getPaymentRails } from '../api';

const BRAND = { bKash: '#e2136e', Nagad: '#ec1c24', Rocket: '#8c3494', 'Agent SMS': 'var(--fk-success)' };
const STATUS_COLOR = {
  OFF: 'default', MOCK: 'blue', SANDBOX: 'gold', LIVE: 'green', ACTIVE: 'green', IDLE: 'default',
};

const ago = (iso) => {
  if (!iso) return 'never';
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

function RailCard({ r }) {
  const brand = BRAND[r.rail] || 'var(--fk-primary)';
  return (
    <div className="fk-card" style={{ padding: 20, height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 10, height: 10, borderRadius: 999, background: brand, display: 'inline-block' }} />
          <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{r.rail}</span>
        </div>
        <Tag color={STATUS_COLOR[r.status] || 'default'} style={{ fontWeight: 800, marginInlineEnd: 0 }}>{r.status}</Tag>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--fk-text-muted)' }}>
        {r.enabled
          ? <><CheckCircle2 size={14} color="var(--fk-success)" /> enabled</>
          : <><XCircle size={14} color="var(--fk-text-muted)" /> disabled</>}
        <span style={{ opacity: 0.4 }}>·</span>
        <span style={{ fontFamily: 'var(--fk-font-mono, monospace)' }}>{r.mode}</span>
      </div>

      <div style={{ display: 'flex', gap: 20, fontSize: 12 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: '.4px' }}>24h sightings</div>
          <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--fk-text-primary)' }}>
            {r.sightings24h}
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginLeft: 6 }}>{r.matched24h} matched</span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: '.4px' }}>last activity</div>
          <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--fk-text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={14} color="var(--fk-text-muted)" />{ago(r.lastActivityAt)}
          </div>
        </div>
      </div>

      {r.baseUrl && (
        <Tooltip title={r.baseUrl}>
          <div style={{ fontSize: 11, fontFamily: 'var(--fk-font-mono, monospace)', color: 'var(--fk-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {r.baseUrl}
          </div>
        </Tooltip>
      )}

      <div style={{ marginTop: 'auto', fontSize: 11, color: 'var(--fk-text-muted)', lineHeight: 1.5 }}>{r.note}</div>
    </div>
  );
}

export default function PaymentRails() {
  const [rails, setRails] = useState([]);
  const [generatedAt, setGeneratedAt] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    getPaymentRails()
      .then((d) => { setRails(d?.rails || []); setGeneratedAt(d?.generatedAt || null); setFailed(false); })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  return (
    <div className="fade-in">
      <PageHeader
        title="Payment Rails"
        subtitle="Which rails are live, what mode they run in, and recent activity."
        actions={<Button icon={<RefreshCw size={14} />} onClick={load}>Refresh</Button>}
      />

      {failed && <Alert type="error" showIcon style={{ marginBottom: 16 }} message="Could not load /api/admin/payment-rails" />}

      <Row gutter={[16, 16]}>
        {rails.map((r) => (
          <Col xs={24} md={12} xxl={6} key={r.rail}><RailCard r={r} /></Col>
        ))}
      </Row>

      <Alert
        style={{ marginTop: 20 }}
        type="info"
        showIcon
        icon={<Activity size={16} />}
        message="Rails are configured through environment variables"
        description={
          <span style={{ fontSize: 12 }}>
            Set <code>BKASH_MODE</code> / <code>NAGAD_MODE</code> / <code>ROCKET_MODE</code> (<code>mock</code> · <code>sandbox</code> · <code>live</code>),
            the matching <code>*_ENABLED=true</code>, and the credential vars for that provider, then restart the backend.
            This page is read-only. The Agent SMS rail is always on and needs no configuration.
            {generatedAt && <> · snapshot {new Date(generatedAt).toLocaleTimeString()}</>}
          </span>
        }
      />
    </div>
  );
}
