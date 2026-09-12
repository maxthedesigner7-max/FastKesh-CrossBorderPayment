import { motion, useReducedMotion } from 'framer-motion';
import { ArtDefs } from './illustrations';

const BLUE = '#0fa968';
const INK = '#0c0d0e';
const SLATE = '#94a3b8';
const LINE = '#e6e4de';
const WASH = '#e7f6ee';
const OK = '#0fa968';
const AMBER = '#d97706';
const RED = '#dc2626';

/* ── Hero: your server ↔ the API ↔ checkout / webhooks / events feed ── */
export function IntegrationMapArt() {
  const reduce = useReducedMotion();
  const spokes = [
    { y: 44, label: 'Hosted checkout' },
    { y: 110, label: 'Signed webhooks' },
    { y: 176, label: 'Events feed' },
  ];
  return (
    <svg viewBox="0 0 480 230" role="img" aria-label="One integration: your server talks to the FastKesh API, which drives the hosted checkout, webhooks and the events feed" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      {/* your server */}
      <rect x="16" y="86" width="118" height="54" rx="12" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
      <text x="75" y="108" fontSize="10" fill={SLATE} textAnchor="middle">Your server</text>
      <text x="75" y="126" fontSize="11" fontWeight="800" fill={INK} textAnchor="middle">sk_live_…</text>

      <path d="M134 113 H196" stroke={BLUE} strokeWidth="2.5" />
      {!reduce && (
        <motion.circle cx={138} cy="113" r="4.5" fill={BLUE} initial={{ cx: 138 }} animate={{ cx: [138, 192] }} transition={{ duration: 1.3, repeat: Infinity, ease: 'easeIn', repeatDelay: 0.7 }} />
      )}

      {/* API core */}
      <rect x="196" y="80" width="96" height="66" rx="14" fill={WASH} stroke={BLUE} strokeWidth="2" />
      <text x="244" y="108" fontSize="10" fontWeight="800" fill={BLUE} textAnchor="middle">/api/v1</text>
      <text x="244" y="124" fontSize="8" fill={SLATE} textAnchor="middle">REST · JSON</text>

      {spokes.map((s, i) => (
        <g key={s.label}>
          <path d={`M292 113 C 330 113, 330 ${s.y + 15}, 360 ${s.y + 15}`} stroke={LINE} strokeWidth="2" fill="none" />
          <rect x="360" y={s.y} width="108" height="30" rx="9" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
          <circle cx="378" cy={s.y + 15} r="4" fill={BLUE} />
          <text x="390" y={s.y + 19} fontSize="9" fontWeight="600" fill={INK}>{s.label}</text>
          {!reduce && (
            <motion.circle cx={292} cy={113}
              r="3.5" fill={BLUE}
              initial={{ cx: 292, cy: 113 }}
              animate={{ cx: [292, 330, 360], cy: [113, s.y + 15, s.y + 15] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut', delay: 0.4 + i * 0.3 }}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

/* ── Payment lifecycle ribbon ── */
export function PaymentStatesArt() {
  const reduce = useReducedMotion();
  const states = ['INIT', 'ASSIGNED', 'PENDING_MATCH', 'COMPLETED'];
  return (
    <svg viewBox="0 0 480 190" role="img" aria-label="Payment states: INIT, ASSIGNED, PENDING_MATCH, COMPLETED, with an EXPIRED branch" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <path d="M46 60 H434" stroke={LINE} strokeWidth="2" />
      {states.map((s, i) => {
        const x = 46 + i * 129;
        const last = i === states.length - 1;
        return (
          <g key={s}>
            {last ? (
              <circle cx={x} cy="60" r="20" fill="#ecfdf5" stroke={OK} strokeWidth="2" />
            ) : (
              <circle cx={x} cy="60" r="16" fill="#fff" stroke={BLUE} strokeWidth="2" />
            )}
            {last && <path d={`M${x - 7} 60 l5 5 l11 -13`} stroke={OK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            <text x={x} y="98" fontSize="9" fontWeight="700" fill={INK} textAnchor="middle" fontFamily="monospace">{s}</text>
          </g>
        );
      })}
      {!reduce && (
        <motion.circle cx={46} cy="60" r="6" fill={BLUE} initial={{ cx: 46 }} animate={{ cx: [46, 175, 304, 433, 433] }} transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.28, 0.56, 0.82, 1] }} />
      )}
      <path d="M175 78 C 200 130, 280 130, 305 80" stroke={LINE} strokeWidth="2" strokeDasharray="4 4" fill="none" />
      <rect x="196" y="128" width="88" height="26" rx="8" fill="#fff" stroke="#fca5a5" filter="url(#fk-shadow)" />
      <text x="240" y="145" fontSize="9" fontWeight="700" fill={RED} textAnchor="middle" fontFamily="monospace">EXPIRED</text>
      <text x="240" y="176" fontSize="8" fill={SLATE} textAnchor="middle">30-min window · payment.failed</text>
    </svg>
  );
}

/* ── Webhook delivery: deliver → 2xx? done : retry → events-feed fallback ── */
export function WebhookFlowArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 210" role="img" aria-label="A webhook is delivered; on a non-2xx it retries with backoff; the events feed is the final fallback" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <rect x="16" y="80" width="96" height="44" rx="10" fill={WASH} stroke={BLUE} />
      <text x="64" y="100" fontSize="9" fontWeight="700" fill={BLUE} textAnchor="middle">POST</text>
      <text x="64" y="114" fontSize="8" fill={SLATE} textAnchor="middle">your webhook</text>

      <path d="M112 102 H168" stroke={SLATE} strokeWidth="2" markerEnd="url(#dev-arr)" />
      <defs><marker id="dev-arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={SLATE} /></marker></defs>

      <path d="M172 102 l16 -16 l16 16 l-16 16 z" fill="#fff" stroke={SLATE} />
      <text x="188" y="106" fontSize="8" fill={INK} textAnchor="middle">2xx?</text>

      {/* yes → done */}
      <path d="M204 94 C 240 70, 300 70, 330 84" stroke={OK} strokeWidth="2" fill="none" markerEnd="url(#dev-arr-ok)" />
      <defs><marker id="dev-arr-ok" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={OK} /></marker></defs>
      <rect x="330" y="70" width="80" height="30" rx="9" fill="#ecfdf5" stroke={OK} />
      <text x="370" y="89" fontSize="9" fontWeight="700" fill="#14532d" textAnchor="middle">delivered</text>

      {/* no → retry */}
      <path d="M188 118 V150" stroke={AMBER} strokeWidth="2" markerEnd="url(#dev-arr-a)" />
      <defs><marker id="dev-arr-a" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={AMBER} /></marker></defs>
      <rect x="120" y="150" width="150" height="30" rx="9" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
      <text x="195" y="169" fontSize="8.5" fill={INK} textAnchor="middle">retry · 1m · 5m · 15m · 1h</text>

      <path d="M270 165 H330" stroke={SLATE} strokeWidth="2" strokeDasharray="3 3" markerEnd="url(#dev-arr)" />
      <rect x="330" y="150" width="130" height="30" rx="9" fill={WASH} stroke={BLUE} />
      <text x="395" y="169" fontSize="8.5" fontWeight="600" fill={BLUE} textAnchor="middle">GET /payments/events</text>

      {!reduce && (
        <motion.circle cx={20} cy="102" r="4" fill={BLUE} initial={{ cx: 20 }} animate={{ cx: [20, 108] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeIn', repeatDelay: 1 }} />
      )}
    </svg>
  );
}

/* ── behaviour glyphs (40×40) ── */
type G = { className?: string };
export const IdempotentGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    <rect x="6" y="10" width="12" height="20" rx="3" fill={WASH} />
    <rect x="22" y="10" width="12" height="20" rx="3" fill={WASH} />
    <path d="M20 15v10" stroke={BLUE} strokeWidth="2.4" />
    <circle cx="20" cy="20" r="2.6" fill={BLUE} />
  </svg>
);
export const HintGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    <path d="M8 14h20m-6-4l6 4-6 4M32 26H12m6-4l-6 4 6 4" stroke={BLUE} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const FeedGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    {[0, 1, 2].map((i) => <rect key={i} x="8" y={10 + i * 8} width="20" height="4" rx="2" fill={WASH} />)}
    <circle cx="30" cy="28" r="3" fill={BLUE} />
    <path d="M30 12v10" stroke={BLUE} strokeWidth="2" strokeDasharray="2 2" />
  </svg>
);
export const SandboxGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    <rect x="8" y="15" width="24" height="12" rx="6" fill={WASH} />
    <circle cx="14" cy="21" r="5" fill={BLUE} />
    <text x="26" y="24" fontSize="7" fontWeight="800" fill={SLATE} textAnchor="middle">mock</text>
  </svg>
);
export const ExactGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    <circle cx="20" cy="20" r="13" fill={WASH} />
    <text x="20" y="24" fontSize="11" fontWeight="800" fill={BLUE} textAnchor="middle">.47</text>
  </svg>
);
export const RateGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    <path d="M8 28 A12 12 0 0 1 32 28" fill="none" stroke={WASH} strokeWidth="4" strokeLinecap="round" />
    <path d="M8 28 A12 12 0 0 1 20 16" fill="none" stroke={BLUE} strokeWidth="4" strokeLinecap="round" />
    <text x="20" y="26" fontSize="7" fontWeight="800" fill={AMBER} textAnchor="middle">429</text>
  </svg>
);
