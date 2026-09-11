import React, { useCallback, useEffect, useState } from 'react';
import { Row, Col, Alert, Tooltip } from 'antd';
import { Gauge, Timer, AlertTriangle, Layers, Coins, XCircle, Wallet, ShieldCheck } from 'lucide-react';
import StatTile from '@fastkesh/shared/StatTile.jsx';
import { getObservability } from '../api';

const ms = (v) => (v == null ? '—' : `${Math.round(v)} ms`);
const num = (v) => (v == null ? '—' : Number(v).toLocaleString());
const usd = (v) => (v == null ? '—' : `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

/**
 * OpsHealthPanel — the confirmation engine + settlement pipeline at a glance.
 * Self-fetching, 30s refresh. Backed by GET /api/admin/observability.
 */
export default function OpsHealthPanel() {
  const [snap, setSnap] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    getObservability()
      .then((d) => { setSnap(d); setFailed(false); })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  if (failed) {
    return (
      <div className="fk-card" style={{ padding: 16, marginBottom: 20 }}>
        <Alert type="error" showIcon message="Ops health unavailable" description="Could not load /api/admin/observability." />
      </div>
    );
  }

  const lat = snap?.matchLatency || {};
  const alerts = snap?.alerts || [];
  const hotKnown = snap && Object.prototype.hasOwnProperty.call(snap, 'hotWalletUsdt') && snap.hotWalletUsdt != null;
  const ledger = snap?.ledgerIntegrity;
  const ledgerProblems = ledger ? (ledger.chainBreaks ?? 0) + (ledger.swapAnomalies ?? 0) : 0;
  const ledgerValue = !ledger || ledger.status === 'PENDING' ? '—' : ledgerProblems === 0 ? 'OK' : `${ledgerProblems} issue${ledgerProblems === 1 ? '' : 's'}`;
  const ledgerSub = ledger?.checkedAt ? `checked ${new Date(ledger.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'first check pending';

  const tiles = [
    { label: 'Match latency (mean)', value: ms(lat.meanMs), sub: `${num(lat.count)} matched`, icon: Timer, accent: 'var(--fk-info)' },
    { label: 'Match latency (max)', value: ms(lat.maxMs), sub: 'sighting → completed', icon: Gauge, accent: 'var(--fk-info)' },
    { label: 'Unmatched sightings', value: num(snap?.sightingsUnmatched), sub: `oldest ${num(snap?.sightingsUnmatchedOldestMinutes)} min`, icon: Layers, accent: (snap?.sightingsUnmatchedOldestMinutes ?? 0) >= 15 ? 'var(--fk-warning)' : 'var(--fk-success)' },
    { label: 'Settlements pending', value: num(snap?.settlementsPendingApproval), sub: 'awaiting approval', icon: AlertTriangle, accent: (snap?.settlementsPendingApproval ?? 0) > 0 ? 'var(--fk-warning)' : 'var(--fk-success)' },
    { label: 'In-flight USDT', value: usd(snap?.settlementsInFlightUsdt), sub: 'broadcast, unconfirmed', icon: Coins, accent: '#6366f1' },
    { label: 'Failed settlements (24h)', value: num(snap?.settlementsFailedLast24h), sub: 'failed + rejected', icon: XCircle, accent: (snap?.settlementsFailedLast24h ?? 0) > 0 ? 'var(--fk-danger)' : 'var(--fk-success)' },
    { label: 'Hot wallet USDT', value: hotKnown ? usd(snap.hotWalletUsdt) : '—', sub: hotKnown ? 'on-chain balance' : 'unknown (mock / unset)', icon: Wallet, accent: 'var(--fk-success)' },
    { label: 'Ledger integrity', value: ledgerValue, sub: ledgerSub, icon: ShieldCheck, accent: ledgerProblems > 0 ? 'var(--fk-danger)' : 'var(--fk-success)' },
  ];

  return (
    <div style={{ marginBottom: 20 }}>
      {alerts.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12, borderRadius: 10 }}
          message={`Ops alert${alerts.length > 1 ? 's' : ''}`}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{alerts.map((a, i) => <li key={i}>{a}</li>)}</ul>}
        />
      )}
      <div className="fk-card">
        <div className="fk-card-header">
          <div>
            <div className="fk-card-title" style={{ fontSize: 13 }}>Ops health</div>
            <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', marginTop: 2 }}>
              Confirmation engine + crypto settlement pipeline · refreshes every 30s
            </div>
          </div>
          {snap?.generatedAt && (
            <Tooltip title="Snapshot time">
              <span style={{ fontSize: 10, color: 'var(--fk-text-muted)' }}>{new Date(snap.generatedAt).toLocaleTimeString()}</span>
            </Tooltip>
          )}
        </div>
        <div className="fk-card-body" style={{ paddingTop: 12 }}>
          <Row gutter={[12, 12]}>
            {tiles.map((t) => (
              <Col xs={12} sm={12} md={8} lg={6} key={t.label}>
                <StatTile {...t} />
              </Col>
            ))}
          </Row>
        </div>
      </div>
    </div>
  );
}
