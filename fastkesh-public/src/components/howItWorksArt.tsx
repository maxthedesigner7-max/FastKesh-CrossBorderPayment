import { motion, useReducedMotion } from 'framer-motion';
import { ArtDefs } from './illustrations';

/*
 * Illustrations specific to the "How it works" page — a different visual set
 * from the shared ones used on the home page.
 */

const BLUE = '#0fa968';
const INK = '#0c0d0e';
const SLATE = '#94a3b8';
const LINE = '#e6e4de';
const WASH = '#e7f6ee';
const OK = '#0fa968';
const AMBER = '#d97706';

/* ── Hero: traditional payout (days) vs FastKesh (seconds) ── */
export function SpeedCompareArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 300" role="img" aria-label="A traditional cross-border payout takes days; FastKesh settles in seconds" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <defs>
        <linearGradient id="hiw-green" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0fa968" />
          <stop offset="1" stopColor="#3fd08e" />
        </linearGradient>
      </defs>

      {/* traditional track */}
      <text x="20" y="60" fontSize="11" fontWeight="700" fill={SLATE}>Traditional cross-border</text>
      <rect x="20" y="72" width="440" height="14" rx="7" fill="#f1f5f9" />
      <rect x="20" y="72" width="440" height="14" rx="7" fill="none" stroke={LINE} />
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={20 + i * 110} y1="72" x2={20 + i * 110} y2="86" stroke={LINE} />
      ))}
      <text x="460" y="104" fontSize="9" fill={SLATE} textAnchor="end">2–5 days · fees · FX spread · reversals</text>
      {reduce ? (
        <circle cx="150" cy="79" r="8" fill={AMBER} />
      ) : (
        <motion.circle cx={28}
          cy="79" r="8" fill={AMBER}
          initial={{ cx: 28 }}
          animate={{ cx: [28, 452] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        />
      )}

      {/* FastKesh track */}
      <text x="20" y="176" fontSize="11" fontWeight="700" fill={INK}>FastKesh</text>
      <rect x="20" y="188" width="440" height="14" rx="7" fill={WASH} />
      <motion.rect width={0}
        x="20" y="188" height="14" rx="7" fill="url(#hiw-green)"
        initial={{ width: 0 }}
        animate={reduce ? { width: 440 } : { width: [0, 440, 440] }}
        transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 4.9, ease: 'easeOut' }}
      />
      <text x="460" y="220" fontSize="9" fill={OK} textAnchor="end">seconds · one ledger entry · no reversal risk</text>
      <g transform="translate(20 240)">
        <rect width="150" height="40" rx="10" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
        <circle cx="22" cy="20" r="7" fill={WASH} />
        <path d="M18 20l3 3 6-6" stroke={OK} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text x="40" y="17" fontSize="9" fill={SLATE}>Merchant balance</text>
        <text x="40" y="30" fontSize="12" fontWeight="800" fill={INK}>+ $24.95</text>
      </g>
    </svg>
  );
}

/* ── Small glyphs for the flow timeline (44×44) ──────────── */
type G = { className?: string };
export const CreateGlyph = ({ className }: G) => (
  <svg viewBox="0 0 44 44" className={className}>
      <ArtDefs />
    <rect x="8" y="8" width="28" height="28" rx="6" fill={WASH} />
    <path d="M22 15v14M15 22h14" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
  </svg>
);
export const PayGlyph = ({ className }: G) => (
  <svg viewBox="0 0 44 44" className={className}>
      <ArtDefs />
    <rect x="13" y="6" width="18" height="32" rx="4" fill={WASH} />
    <rect x="16" y="10" width="12" height="18" rx="1.5" fill="#fff" filter="url(#fk-shadow)" />
    <text x="22" y="23" fontSize="9" fontWeight="800" fill={BLUE} textAnchor="middle">৳</text>
    <circle cx="22" cy="33" r="1.6" fill={BLUE} />
  </svg>
);
export const ConfirmGlyph = ({ className }: G) => (
  <svg viewBox="0 0 44 44" className={className}>
      <ArtDefs />
    <circle cx="22" cy="22" r="14" fill={WASH} />
    <circle cx="22" cy="22" r="14" fill="none" stroke={BLUE} strokeWidth="2" strokeDasharray="4 4" />
    <path d="M15 22l5 5 9-11" stroke={BLUE} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const SettleGlyph = ({ className }: G) => (
  <svg viewBox="0 0 44 44" className={className}>
      <ArtDefs />
    <rect x="7" y="14" width="18" height="16" rx="3" fill={WASH} />
    <path d="M25 22h12m-4-4l4 4-4 4" stroke={OK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ── Swap-explainer glyphs (56×44) ──────────────────────── */
export const PoolsGlyph = ({ className }: G) => (
  <svg viewBox="0 0 64 44" className={className}>
      <ArtDefs />
    <rect x="4" y="10" width="24" height="24" rx="5" fill={WASH} />
    <rect x="8" y="24" width="16" height="6" rx="3" fill={BLUE} />
    <rect x="36" y="10" width="24" height="24" rx="5" fill="#ecfdf5" />
    <rect x="40" y="24" width="16" height="6" rx="3" fill="#8fd14f" />
    <path d="M28 22h8" stroke={SLATE} strokeWidth="2" strokeDasharray="2 3" />
  </svg>
);
export const AtomicGlyph = ({ className }: G) => (
  <svg viewBox="0 0 64 44" className={className}>
      <ArtDefs />
    <rect x="10" y="8" width="44" height="12" rx="4" fill={WASH} />
    <rect x="10" y="24" width="44" height="12" rx="4" fill={WASH} />
    <path d="M20 14h24M20 30h24" stroke={BLUE} strokeWidth="2.4" strokeLinecap="round" />
    <path d="M32 20v4" stroke={BLUE} strokeWidth="2.4" />
    <circle cx="32" cy="22" r="3.2" fill={BLUE} />
  </svg>
);
export const DerivedGlyph = ({ className }: G) => (
  <svg viewBox="0 0 64 44" className={className}>
      <ArtDefs />
    {[0, 1, 2].map((i) => (
      <rect key={i} x="8" y={8 + i * 10} width="30" height="6" rx="3" fill={WASH} />
    ))}
    <path d="M46 10h8l-6 6 6 6h-8" stroke={BLUE} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <text x="50" y="40" fontSize="10" fontWeight="800" fill={INK} textAnchor="middle">Σ</text>
  </svg>
);

/* ── Confirmation: three distinct rail scenes (200×130) ─── */
export function RailScenes() {
  const reduce = useReducedMotion();
  return (
    <div className="grid gap-3">
      {/* PGW callback */}
      <div className="card">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 120 60" className="h-14 w-28 shrink-0">
      <ArtDefs />
            <rect x="4" y="10" width="52" height="40" rx="6" fill={WASH} />
            <text x="30" y="34" fontSize="9" fontWeight="800" fill={BLUE} textAnchor="middle">PGW</text>
            <path d="M56 30h30" stroke={BLUE} strokeWidth="2.4" markerEnd="url(#hiw-arr)" />
            <rect x="86" y="16" width="30" height="28" rx="5" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
            <path d="M94 30l4 4 8-9" stroke={OK} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <defs>
              <marker id="hiw-arr" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
                <path d="M0 0 L5 3 L0 6 z" fill={BLUE} />
              </marker>
            </defs>
          </svg>
          <div>
            <div className="text-sm font-bold text-ink">Official mobile money</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              The customer pays on the bKash / Nagad / Rocket gateway. The provider’s callback echoes
              your reference and the payment settles.
            </p>
          </div>
        </div>
      </div>

      {/* SMS */}
      <div className="card">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 120 60" className="h-14 w-28 shrink-0">
      <ArtDefs />
            <rect x="6" y="8" width="72" height="30" rx="8" fill={WASH} />
            <path d="M18 38l-6 8 14-4z" fill={WASH} />
            <text x="14" y="22" fontSize="7" fill={INK}>You received</text>
            <text x="14" y="32" fontSize="9" fontWeight="800" fill={INK}>Tk 2,856.47</text>
            {!reduce && (
              <motion.circle
                cx="96" cy="24" r="5" fill={BLUE}
                animate={{ x: [0, 14], opacity: [1, 0] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              />
            )}
            <rect x="100" y="14" width="16" height="20" rx="3" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
          </svg>
          <div>
            <div className="text-sm font-bold text-ink">Agent SMS forwarder</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              The customer sends to an agent wallet; the “you received Tk X” SMS is forwarded and
              matched on the exact amount. No merchant account needed.
            </p>
          </div>
        </div>
      </div>

      {/* I've paid + clock */}
      <div className="card">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 120 60" className="h-14 w-28 shrink-0">
      <ArtDefs />
            <rect x="8" y="18" width="60" height="24" rx="12" fill={BLUE} />
            <text x="38" y="34" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">I’ve paid</text>
            <circle cx="92" cy="30" r="14" fill="#fff" stroke={LINE} />
            <path d="M92 22v9l6 3" stroke={AMBER} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <div className="text-sm font-bold text-ink">Customer confirmation</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              “I’ve paid” moves the payment to pending and asks the matcher to look now — but a real
              sighting from another rail still has to confirm it.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Settlement state ribbon ────────────────────────────── */
export function SettlementMachine() {
  const reduce = useReducedMotion();
  const nodes = ['Requested', 'Approved', 'Submitted', 'Confirmed'];
  return (
    <svg viewBox="0 0 480 220" role="img" aria-label="Settlement state machine: requested, approved, submitted, confirmed, with a failed or rejected branch" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <path d="M60 70 H420" stroke={LINE} strokeWidth="2" />
      {nodes.map((n, i) => {
        const x = 60 + i * 120;
        return (
          <g key={n}>
            {i === nodes.length - 1 ? (
              <>
                <circle cx={x} cy="70" r="22" fill="#ecfdf5" stroke={OK} strokeWidth="2" />
                <path d={`M${x - 8} 70 l6 6 l12 -14`} stroke={OK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </>
            ) : (
              <circle cx={x} cy="70" r="18" fill="#fff" stroke={BLUE} strokeWidth="2" />
            )}
            <text x={x} y="112" fontSize="10" fontWeight="700" fill={INK} textAnchor="middle">{n}</text>
          </g>
        );
      })}
      {!reduce && (
        <motion.circle cx={60}
          cy="70" r="6" fill={BLUE}
          initial={{ cx: 60 }}
          animate={{ cx: [60, 180, 300, 420, 420] }}
          transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.25, 0.5, 0.8, 1] }}
        />
      )}
      {/* fail branch */}
      <path d="M120 88 C 140 150, 220 150, 240 96" stroke={LINE} strokeWidth="2" strokeDasharray="4 4" fill="none" />
      <rect x="182" y="150" width="120" height="30" rx="8" fill="#fff" stroke="#fca5a5" filter="url(#fk-shadow)" />
      <text x="242" y="169" fontSize="9" fontWeight="700" fill="#b91c1c" textAnchor="middle">Failed / Rejected</text>
      <text x="242" y="200" fontSize="9" fill={SLATE} textAnchor="middle">reserve credited back · payout.failed</text>
    </svg>
  );
}
