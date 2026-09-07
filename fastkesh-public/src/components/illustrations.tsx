import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/*
 * Brand illustrations — custom inline SVG, no external assets. Geometric,
 * in the FastKesh palette, with a little motion where it clarifies the idea.
 * Each is drawn on a ~480×340 canvas and scales to its container.
 */

const INK = '#0f172a';
const BLUE = '#2457d6';
const BLUE_D = '#1b47b5';
const SLATE = '#94a3b8';
const LINE = '#e2e8f0';
const WASH = '#eef2fe';
const OK = '#16a34a';

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 480 340" role="img" aria-label={label} className="mx-auto block h-auto w-full max-w-[460px]">
      <defs>
        <linearGradient id="fk-blue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor={BLUE_D} />
        </linearGradient>
        <linearGradient id="fk-green" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6fbf3f" />
          <stop offset="1" stopColor="#b9dd6d" />
        </linearGradient>
        <filter id="fk-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#0f172a" floodOpacity="0.10" />
        </filter>
      </defs>
      {children}
    </svg>
  );
}

/* ── The atomic swap: agent float → merchant balance, token in transit ── */
export function SwapArt() {
  const reduce = useReducedMotion();
  return (
    <Frame label="An agent's USD float is swapped for a merchant credit in one ledger transaction">
      {/* connector */}
      <path d="M150 170 H330" stroke={LINE} strokeWidth="2" strokeDasharray="4 6" />
      {/* agent pool */}
      <g filter="url(#fk-shadow)">
        <rect x="26" y="96" width="150" height="148" rx="18" fill="#fff" stroke={LINE} />
      </g>
      <circle cx="60" cy="130" r="12" fill={WASH} />
      <circle cx="60" cy="130" r="5" fill={BLUE} />
      <text x="82" y="126" fontSize="12" fontWeight="700" fill={INK}>Agent</text>
      <text x="82" y="142" fontSize="10" fill={SLATE}>USD float</text>
      <rect x="42" y="164" width="118" height="10" rx="5" fill={WASH} />
      <rect x="42" y="164" width="86" height="10" rx="5" fill="url(#fk-blue)" />
      <text x="42" y="200" fontSize="20" fontWeight="800" fill={INK}>$8,240</text>
      <text x="42" y="220" fontSize="10" fill={SLATE}>pre-funded</text>

      {/* merchant pool */}
      <g filter="url(#fk-shadow)">
        <rect x="304" y="96" width="150" height="148" rx="18" fill="#fff" stroke={LINE} />
      </g>
      <circle cx="338" cy="130" r="12" fill={WASH} />
      <path d="M334 130 h8 M338 126 v8" stroke={BLUE} strokeWidth="2.4" strokeLinecap="round" />
      <text x="360" y="126" fontSize="12" fontWeight="700" fill={INK}>Merchant</text>
      <text x="360" y="142" fontSize="10" fill={SLATE}>USD balance</text>
      <rect x="320" y="164" width="118" height="10" rx="5" fill={WASH} />
      <rect x="320" y="164" width="112" height="10" rx="5" fill="url(#fk-green)" />
      <text x="320" y="200" fontSize="20" fontWeight="800" fill={INK}>$12,505</text>
      <text x="320" y="220" fontSize="10" fill={OK}>+$24.95 just now</text>

      {/* taka note dropping into the agent */}
      <motion.g
        initial={reduce ? {} : { y: -30, opacity: 0 }}
        whileInView={reduce ? {} : { y: 0, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <rect x="70" y="60" width="60" height="34" rx="6" fill="url(#fk-green)" />
        <text x="100" y="82" fontSize="15" fontWeight="800" fill="#14532d" textAnchor="middle">৳</text>
      </motion.g>

      {/* token travelling agent → merchant */}
      {reduce ? (
        <circle cx="240" cy="170" r="9" fill="url(#fk-blue)" />
      ) : (
        <motion.circle
          r="9"
          fill="url(#fk-blue)"
          cy="170"
          initial={{ cx: 150 }}
          animate={{ cx: [150, 330] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }}
        />
      )}
      <text x="240" y="150" fontSize="10" fill={SLATE} textAnchor="middle">one ledger txn</text>
    </Frame>
  );
}

/* ── Confirmation: three rails converge on a match ── */
export function RailsArt() {
  const reduce = useReducedMotion();
  const rails = [
    { y: 74, label: 'Official mobile money' },
    { y: 170, label: 'Agent SMS forwarder' },
    { y: 266, label: 'Customer confirmation' },
  ];
  return (
    <Frame label="Evidence from three rails is reconciled against every open payment">
      {rails.map((r, i) => (
        <g key={r.label}>
          <path d={`M150 ${r.y} C 230 ${r.y}, 250 170, 320 170`} stroke={LINE} strokeWidth="2" fill="none" />
          <g filter="url(#fk-shadow)">
            <rect x="20" y={r.y - 22} width="132" height="44" rx="12" fill="#fff" stroke={LINE} />
          </g>
          <circle cx="42" cy={r.y} r="6" fill={i === 2 ? SLATE : BLUE} />
          <text x="58" y={r.y + 4} fontSize="10" fontWeight="600" fill={INK}>{r.label}</text>
          {!reduce && (
            <motion.circle
              r="4"
              fill={i === 2 ? SLATE : BLUE}
              initial={{ cx: 150, cy: r.y }}
              animate={{ cx: [150, 250, 320], cy: [r.y, 170, 170] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeIn', delay: i * 0.4, repeatDelay: 0.3 }}
            />
          )}
        </g>
      ))}
      {/* match node */}
      <g filter="url(#fk-shadow)">
        <circle cx="360" cy="170" r="46" fill="#fff" stroke={LINE} />
      </g>
      <circle cx="360" cy="170" r="30" fill="url(#fk-blue)" />
      <path d="M347 170 l9 9 l18 -20" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="360" y="238" fontSize="11" fontWeight="700" fill={INK} textAnchor="middle">Matched</text>
      <text x="360" y="254" fontSize="9" fill={SLATE} textAnchor="middle">exact amount</text>
    </Frame>
  );
}

/* ── Hosted checkout: a phone with the exact amount ── */
export function CheckoutArt() {
  const reduce = useReducedMotion();
  return (
    <Frame label="A hosted checkout page showing the exact taka amount to pay">
      <g filter="url(#fk-shadow)">
        <rect x="150" y="24" width="180" height="292" rx="26" fill="#fff" stroke={LINE} />
      </g>
      <rect x="150" y="24" width="180" height="52" rx="26" fill="url(#fk-blue)" />
      <rect x="150" y="50" width="180" height="26" fill="url(#fk-blue)" />
      <text x="240" y="56" fontSize="11" fontWeight="700" fill="#fff" textAnchor="middle">FastKesh checkout</text>
      <text x="172" y="112" fontSize="10" fill={SLATE}>Pay exactly</text>
      <text x="172" y="140" fontSize="26" fontWeight="800" fill={INK}>৳2,856.47</text>
      <text x="172" y="158" fontSize="9" fill={SLATE}>≈ $25.00 · expires in 29:41</text>

      {['bKash', 'Nagad', 'Rocket'].map((m, i) => (
        <g key={m}>
          <rect x="172" y={182 + i * 34} width="136" height="26" rx="8" fill={i === 0 ? WASH : '#f8fafc'} stroke={i === 0 ? BLUE : LINE} />
          <circle cx="188" cy={195 + i * 34} r="5" fill={i === 0 ? BLUE : SLATE} />
          <text x="202" y={199 + i * 34} fontSize="10" fontWeight="600" fill={INK}>{m}</text>
        </g>
      ))}
      {reduce ? (
        <rect x="172" y="292" width="136" height="20" rx="8" fill={OK} />
      ) : (
        <motion.rect
          x="172" y="292" width="136" height="20" rx="8" fill={OK}
          initial={{ opacity: 0.35 }}
          animate={{ opacity: [0.35, 1, 0.35] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}
      <text x="240" y="306" fontSize="9" fontWeight="700" fill="#fff" textAnchor="middle">Confirming…</text>
    </Frame>
  );
}

/* ── Settlement: USD balance → USDT / bank ── */
export function SettlementArt() {
  return (
    <Frame label="A USD balance withdrawn as USDT on TRON or to a Bangladeshi bank">
      <g filter="url(#fk-shadow)">
        <rect x="24" y="126" width="150" height="88" rx="16" fill="#fff" stroke={LINE} />
      </g>
      <text x="42" y="158" fontSize="10" fill={SLATE}>Your balance</text>
      <text x="42" y="184" fontSize="22" fontWeight="800" fill={INK}>$12,505</text>

      <path d="M174 152 C 240 152, 250 92, 320 92" stroke={LINE} strokeWidth="2" fill="none" />
      <path d="M174 188 C 240 188, 250 248, 320 248" stroke={LINE} strokeWidth="2" fill="none" />

      {/* USDT */}
      <g filter="url(#fk-shadow)">
        <rect x="320" y="56" width="136" height="74" rx="14" fill="#fff" stroke={LINE} />
      </g>
      <circle cx="344" cy="93" r="12" fill="url(#fk-green)" />
      <text x="344" y="97" fontSize="10" fontWeight="800" fill="#14532d" textAnchor="middle">₮</text>
      <text x="364" y="88" fontSize="11" fontWeight="700" fill={INK}>USDT</text>
      <text x="364" y="103" fontSize="9" fill={SLATE}>TRON · self-custody</text>

      {/* bank */}
      <g filter="url(#fk-shadow)">
        <rect x="320" y="212" width="136" height="74" rx="14" fill="#fff" stroke={LINE} />
      </g>
      <rect x="332" y="238" width="24" height="22" rx="3" fill={WASH} stroke={BLUE} />
      <path d="M332 244 h24 M340 238 v22 M348 238 v22" stroke={BLUE} strokeWidth="1.6" />
      <text x="366" y="244" fontSize="11" fontWeight="700" fill={INK}>BDT bank</text>
      <text x="366" y="259" fontSize="9" fill={SLATE}>local transfer</text>
    </Frame>
  );
}

/* ── Ledger: append-only double entry ── */
export function LedgerArt() {
  const reduce = useReducedMotion();
  const rows = [
    ['Customer payment received', '+ ৳2,856', 'agent'],
    ['Principal settlement', '− $25.00', 'agent'],
    ['Merchant payout', '+ $24.50', 'merchant'],
    ['Agent commission', '+ $0.015', 'agent'],
    ['Platform fee', '+ $0.035', 'platform'],
  ];
  return (
    <Frame label="Every balance is the running total of an append-only, double-entry ledger">
      <g filter="url(#fk-shadow)">
        <rect x="60" y="34" width="360" height="272" rx="18" fill="#fff" stroke={LINE} />
      </g>
      <text x="84" y="64" fontSize="11" fontWeight="800" fill={INK}>Atomic swap · txn 10432</text>
      <line x1="84" y1="78" x2="396" y2="78" stroke={LINE} />
      {rows.map((r, i) => (
        <motion.g
          key={r[0]}
          initial={reduce ? {} : { opacity: 0, x: -10 }}
          whileInView={reduce ? {} : { opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 + i * 0.09, duration: 0.4 }}
        >
          <circle cx="92" cy={104 + i * 40} r="3.5" fill={BLUE} />
          <text x="106" y={108 + i * 40} fontSize="10.5" fill={INK}>{r[0]}</text>
          <text x="396" y={108 + i * 40} fontSize="10.5" fontWeight="700" fill={r[1].startsWith('−') ? '#b91c1c' : OK} textAnchor="end">{r[1]}</text>
          <text x="106" y={121 + i * 40} fontSize="8" fill={SLATE}>{r[2]}</text>
        </motion.g>
      ))}
      <text x="84" y="292" fontSize="9" fill={SLATE}>one database transaction — all of it, or none</text>
    </Frame>
  );
}

/* ── Coverage: Bangladesh, USD in / taka out ── */
export function CoverageArt() {
  const reduce = useReducedMotion();
  return (
    <Frame label="Bangladesh coverage — USD in, taka to the customer">
      <path
        d="M196 40 C 250 44, 300 70, 300 120 C 300 150, 280 165, 296 200 C 308 228, 300 270, 250 292 C 205 312, 150 300, 140 250 C 132 210, 160 195, 150 160 C 142 128, 150 70, 196 40 Z"
        fill={WASH}
        stroke={BLUE}
        strokeWidth="2"
      />
      {[
        [212, 110, 'bKash'],
        [178, 175, 'Nagad'],
        [244, 210, 'Rocket'],
      ].map(([x, y, l], i) => (
        <g key={l as string}>
          {!reduce && (
            <motion.circle
              cx={x as number}
              cy={y as number}
              r="6"
              fill={BLUE}
              initial={{ opacity: 0.5, scale: 1 }}
              animate={{ opacity: [0.5, 0, 0.5], scale: [1, 3, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.6 }}
            />
          )}
          <circle cx={x as number} cy={y as number} r="5" fill={BLUE} />
          <text x={(x as number) + 12} y={(y as number) + 4} fontSize="10" fontWeight="600" fill={INK}>{l}</text>
        </g>
      ))}
      <g filter="url(#fk-shadow)">
        <rect x="20" y="150" width="70" height="40" rx="10" fill="#fff" stroke={LINE} />
      </g>
      <text x="55" y="168" fontSize="9" fill={SLATE} textAnchor="middle">You send</text>
      <text x="55" y="182" fontSize="13" fontWeight="800" fill={INK} textAnchor="middle">USD</text>
      <path d="M92 170 H140" stroke={BLUE} strokeWidth="2" markerEnd="url(#fk-arrow)" />
      <defs>
        <marker id="fk-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0 0 L6 3 L0 6 z" fill={BLUE} />
        </marker>
      </defs>
      <g filter="url(#fk-shadow)">
        <rect x="392" y="150" width="70" height="40" rx="10" fill="#fff" stroke={LINE} />
      </g>
      <text x="427" y="168" fontSize="9" fill={SLATE} textAnchor="middle">They pay</text>
      <text x="427" y="182" fontSize="13" fontWeight="800" fill={INK} textAnchor="middle">৳ BDT</text>
    </Frame>
  );
}
