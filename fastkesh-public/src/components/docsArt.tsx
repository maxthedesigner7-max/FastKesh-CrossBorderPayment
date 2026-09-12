import { motion, useReducedMotion } from 'framer-motion';
import { ArtDefs } from './illustrations';

const BLUE = '#0fa968';
const INK = '#0c0d0e';
const SLATE = '#94a3b8';
const LINE = '#e6e4de';
const WASH = '#e7f6ee';
const OK = '#0fa968';
const GREEN = '#8fd14f';

function Node({ x, y, label, sub }: { x: number; y: number; label: string; sub?: string }) {
  return (
    <g>
      <rect x={x - 52} y={y - 20} width="104" height={sub ? 42 : 32} rx="10" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
      <text x={x} y={sub ? y - 4 : y + 4} fontSize="10" fontWeight="700" fill={INK} textAnchor="middle">{label}</text>
      {sub && <text x={x} y={y + 12} fontSize="8" fill={SLATE} textAnchor="middle">{sub}</text>}
    </g>
  );
}

/* ── The whole platform in one picture ── */
export function PlatformMapArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 320" role="img" aria-label="How the platform fits together: a customer pays an agent, the ledger moves USD to the merchant, and operations oversees it" className="mx-auto block h-auto w-full max-w-[520px]">
      <ArtDefs />
      {/* ledger core */}
      <circle cx="240" cy="160" r="46" fill={WASH} stroke={BLUE} strokeWidth="2" />
      <text x="240" y="156" fontSize="11" fontWeight="800" fill={BLUE} textAnchor="middle">Ledger</text>
      <text x="240" y="170" fontSize="8" fill={SLATE} textAnchor="middle">append-only</text>

      <Node x={90} y={70} label="Merchant" sub="prices in USD" />
      <Node x={90} y={252} label="Customer" sub="pays in ৳" />
      <Node x={390} y={252} label="Agent" sub="USD float" />
      <Node x={390} y={70} label="Operations" sub="rates · reviews" />

      {/* flows */}
      <path d="M110 240 C 180 220, 200 210, 340 244" stroke={GREEN} strokeWidth="2.5" fill="none" markerEnd="url(#d-g)" />
      <text x="220" y="252" fontSize="8" fill={SLATE} textAnchor="middle">pays ৳ to</text>
      <path d="M362 232 C 320 200, 300 190, 286 178" stroke={BLUE} strokeWidth="2.5" fill="none" markerEnd="url(#d-b)" />
      <path d="M196 150 C 160 120, 140 100, 118 84" stroke={BLUE} strokeWidth="2.5" fill="none" markerEnd="url(#d-b)" />
      <text x="150" y="128" fontSize="8" fill={SLATE} textAnchor="middle">USD credited</text>
      <path d="M362 84 C 320 110, 300 120, 284 140" stroke={SLATE} strokeWidth="1.6" strokeDasharray="3 3" fill="none" />

      <defs>
        <marker id="d-b" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={BLUE} /></marker>
        <marker id="d-g" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={GREEN} /></marker>
      </defs>

      {!reduce && (
        <motion.circle cx={362} cy={232} r="5" fill={BLUE} initial={{ cx: 362, cy: 232 }} animate={{ cx: [362, 286], cy: [232, 178] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeIn', repeatDelay: 0.8 }} />
      )}
    </svg>
  );
}

/* ── Agent: float, an incoming job, confirm, commission ── */
export function AgentFlowArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 220" role="img" aria-label="An agent's float covers a customer payment; the agent confirms and earns commission" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <text x="20" y="30" fontSize="10" fontWeight="700" fill={SLATE}>USD float</text>
      <rect x="20" y="38" width="180" height="14" rx="7" fill={WASH} />
      <motion.rect width={150} x="20" y="38" height="14" rx="7" fill={BLUE}
        initial={{ width: 150 }} animate={reduce ? { width: 150 } : { width: [150, 116, 116] }}
        transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1 }} />
      <text x="20" y="74" fontSize="15" fontWeight="800" fill={INK}>$8,240</text>

      <g>
        <rect x="250" y="26" width="210" height="52" rx="12" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
        <circle cx="272" cy="52" r="8" fill={WASH} />
        <path d="M268 52h8M272 48v8" stroke={BLUE} strokeWidth="2" strokeLinecap="round" />
        <text x="290" y="46" fontSize="9" fontWeight="700" fill={INK}>New payout to fulfil</text>
        <text x="290" y="60" fontSize="9" fill={SLATE}>৳2,856.47 · confirm when paid</text>
      </g>

      <path d="M355 82 V120" stroke={LINE} strokeWidth="2" strokeDasharray="3 3" />
      <g>
        <rect x="250" y="120" width="100" height="30" rx="9" fill={OK} />
        <text x="300" y="139" fontSize="10" fontWeight="800" fill="#fff" textAnchor="middle">Confirm</text>
      </g>
      <g>
        <rect x="366" y="120" width="94" height="30" rx="9" fill="#ecfdf5" stroke={OK} />
        <text x="413" y="139" fontSize="10" fontWeight="800" fill="#14532d" textAnchor="middle">+ commission</text>
      </g>

      <text x="20" y="140" fontSize="9" fill={SLATE}>Float drops by the USD amount, then rises by your share of the spread.</text>
      <text x="20" y="196" fontSize="9" fill={SLATE}>Trust score: +0.01 per completed payment · −0.05 if one expires unconfirmed.</text>
    </svg>
  );
}

/* ── Operations: the four approval queues ── */
export function OpsQueuesArt() {
  const reduce = useReducedMotion();
  const queues = [
    ['Agent float top-ups', '3'],
    ['Agent payouts', '1'],
    ['Crypto settlements', '2'],
    ['Merchant BDT payouts', '1'],
  ];
  return (
    <svg viewBox="0 0 480 210" role="img" aria-label="Operations works four approval queues: agent float, agent payouts, crypto settlements and merchant bank payouts" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      {queues.map(([label, n], i) => {
        const x = 20 + (i % 2) * 236;
        const y = 20 + Math.floor(i / 2) * 84;
        return (
          <motion.g key={label}
            initial={reduce ? {} : { opacity: 0, y: y + 8 }}
            whileInView={reduce ? {} : { opacity: 1, y }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
          >
            <rect x={x} y={y} width="224" height="68" rx="12" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
            <text x={x + 16} y={y + 30} fontSize="10" fontWeight="700" fill={INK}>{label}</text>
            <text x={x + 16} y={y + 48} fontSize="8" fill={SLATE}>verify → approve</text>
            <circle cx={x + 200} cy={y + 34} r="13" fill={WASH} />
            <text x={x + 200} y={y + 38} fontSize="11" fontWeight="800" fill={BLUE} textAnchor="middle">{n}</text>
          </motion.g>
        );
      })}
      <text x="20" y="200" fontSize="9" fill={SLATE}>FX &amp; spread changes are maker-checker — one admin proposes, another approves.</text>
    </svg>
  );
}

/* ── SMS forwarder pipeline ── */
export function SmsForwardArt() {
  const reduce = useReducedMotion();
  const stops = [
    { x: 40, label: 'SIM', sub: '“Tk 2,856.47”' },
    { x: 170, label: 'Forwarder', sub: 'app on the phone' },
    { x: 310, label: 'FastKesh', sub: 'parse + match' },
    { x: 440, label: 'Matched', sub: 'payment settles' },
  ];
  return (
    <svg viewBox="0 0 480 170" role="img" aria-label="The agent's SIM gets a payment SMS; a phone app forwards it to FastKesh, which parses and matches it" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <path d="M40 70 H440" stroke={LINE} strokeWidth="2" />
      {stops.map((s, i) => (
        <g key={s.label}>
          <circle cx={s.x} cy="70" r={i === stops.length - 1 ? 16 : 13} fill={i === stops.length - 1 ? '#ecfdf5' : '#fff'} stroke={i === stops.length - 1 ? OK : BLUE} strokeWidth="2" />
          {i === stops.length - 1 && <path d={`M${s.x - 6} 70 l4 4 l9 -10`} stroke={OK} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          <text x={s.x} y="102" fontSize="9" fontWeight="700" fill={INK} textAnchor="middle">{s.label}</text>
          <text x={s.x} y="116" fontSize="7.5" fill={SLATE} textAnchor="middle">{s.sub}</text>
        </g>
      ))}
      {!reduce && (
        <motion.circle cx={40} cy="70" r="5" fill={BLUE} initial={{ cx: 40 }} animate={{ cx: [40, 170, 310, 440, 440] }} transition={{ duration: 3, repeat: Infinity, times: [0, 0.3, 0.6, 0.85, 1] }} />
      )}
      <text x="240" y="150" fontSize="9" fill={SLATE} textAnchor="middle">No third-party merchant account — works the day an agent installs the app.</text>
    </svg>
  );
}
