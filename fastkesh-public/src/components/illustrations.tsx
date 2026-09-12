import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/*
 * Brand illustrations — custom inline SVG, no external assets.
 *
 * Each is drawn on a 480×340 canvas and scales to its container. The shared
 * <Frame> carries the whole visual language: accent and ink gradients, a
 * two-layer shadow, an accent glow, and a faint grid the panels sit on. Motion
 * is orchestrated rather than decorative — value moves along a path, a node
 * pulses when it receives it — and every animated piece has a still, visible
 * resting state for prefers-reduced-motion.
 */

const INK = '#0c0d0e';
const ACCENT = '#0fa968';
const ACCENT_D = '#0b8a54';
const ACCENT_L = '#3fd08e';
const SLATE = '#94a3b8';
const LINE = '#e6e4de';
const WASH = '#e7f6ee';
const MONO = 'ui-monospace, "JetBrains Mono", SFMono-Regular, Menlo, monospace';

/**
 * The shared visual language, as a <defs> block any illustration can drop in.
 * Exported so the per-page art sets get the same gradients, shadow and glow
 * instead of each drawing in its own flat style.
 */
export function ArtDefs() {
  return (
    <defs>
        <linearGradient id="fk-accent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={ACCENT_L} />
          <stop offset="0.55" stopColor={ACCENT} />
          <stop offset="1" stopColor={ACCENT_D} />
        </linearGradient>
        <linearGradient id="fk-accent-soft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ACCENT} stopOpacity="0.16" />
          <stop offset="1" stopColor={ACCENT} stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id="fk-ink" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#1a1c1e" />
          <stop offset="1" stopColor={INK} />
        </linearGradient>
        {/* a barely-there sheen so flat panels read as surfaces */}
        <linearGradient id="fk-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fbfaf7" stopOpacity="0.9" />
        </linearGradient>
        <radialGradient id="fk-halo">
          <stop offset="0" stopColor={ACCENT} stopOpacity="0.34" />
          <stop offset="1" stopColor={ACCENT} stopOpacity="0" />
        </radialGradient>

        <filter id="fk-shadow" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor={INK} floodOpacity="0.06" />
          <feDropShadow dx="0" dy="12" stdDeviation="16" floodColor={INK} floodOpacity="0.10" />
        </filter>
        <filter id="fk-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <pattern id="fk-grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0 H0 V16" fill="none" stroke={INK} strokeOpacity="0.05" strokeWidth="1" />
        </pattern>
      <marker id="fk-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill={ACCENT} />
      </marker>
    </defs>
  );
}

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg
      viewBox="0 0 480 340"
      role="img"
      aria-label={label}
      className="mx-auto block h-auto w-full max-w-[460px]"
    >
      <ArtDefs />
      <rect width="480" height="340" fill="url(#fk-grid)" />
      {children}
    </svg>
  );
}

/** A connector whose dashes drift, so a still diagram reads as a live flow. */
function Flow({ d, delay = 0, reduce }: { d: string; delay?: number; reduce: boolean | null }) {
  return (
    <>
      <path d={d} stroke={LINE} strokeWidth="2" fill="none" />
      {!reduce && (
        <motion.path
          d={d}
          stroke={ACCENT}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          strokeDasharray="5 11"
          animate={{ strokeDashoffset: [0, -32] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear', delay }}
        />
      )}
    </>
  );
}

/* ── The atomic swap: agent float → merchant balance ── */
export function SwapArt() {
  const reduce = useReducedMotion();
  return (
    <Frame label="An agent's USD float is swapped for a merchant credit in one ledger transaction">
      <Flow d="M176 170 H304" reduce={reduce} />

      {/* agent pool */}
      <g filter="url(#fk-shadow)">
        <rect x="26" y="96" width="150" height="148" rx="18" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      <circle cx="60" cy="130" r="12" fill={WASH} />
      <circle cx="60" cy="130" r="5" fill="url(#fk-accent)" />
      <text x="82" y="126" fontSize="12" fontWeight="700" fill={INK}>Agent</text>
      <text x="82" y="142" fontSize="10" fill={SLATE}>USD float</text>
      <rect x="42" y="164" width="118" height="10" rx="5" fill={WASH} />
      <motion.rect
        x="42" y="164" width={86} height="10" rx="5" fill="url(#fk-accent)"
        initial={reduce ? { width: 86 } : { width: 110 }}
        whileInView={{ width: 86 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      />
      <text x="42" y="200" fontSize="20" fontWeight="800" fill={INK} fontFamily={MONO}>$8,240</text>
      <text x="42" y="220" fontSize="10" fill={SLATE}>pre-funded</text>

      {/* merchant pool — haloed, it's the side that receives */}
      <circle cx="379" cy="170" r="82" fill="url(#fk-halo)" />
      <g filter="url(#fk-shadow)">
        <rect x="304" y="96" width="150" height="148" rx="18" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      <circle cx="338" cy="130" r="12" fill={WASH} />
      <path d="M334 130 h8 M338 126 v8" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" />
      <text x="360" y="126" fontSize="12" fontWeight="700" fill={INK}>Merchant</text>
      <text x="360" y="142" fontSize="10" fill={SLATE}>USD balance</text>
      <rect x="320" y="164" width="118" height="10" rx="5" fill={WASH} />
      <motion.rect
        x="320" y="164" width={112} height="10" rx="5" fill="url(#fk-accent)"
        initial={reduce ? { width: 112 } : { width: 88 }}
        whileInView={{ width: 112 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      />
      <text x="320" y="200" fontSize="20" fontWeight="800" fill={INK} fontFamily={MONO}>$12,505</text>
      <text x="320" y="220" fontSize="10" fill={ACCENT} fontWeight="700">+$24.95 just now</text>

      {/* the taka the customer paid, dropping to the agent */}
      <motion.g
        initial={reduce ? {} : { y: -34, opacity: 0 }}
        whileInView={reduce ? {} : { y: 0, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.15 }}
      >
        <rect x="70" y="58" width="60" height="34" rx="8" fill="url(#fk-accent)" />
        <text x="100" y="81" fontSize="16" fontWeight="800" fill="#04301d" textAnchor="middle">৳</text>
      </motion.g>

      {/* value in transit — two staggered carriers */}
      {reduce ? (
        <circle cx="240" cy="170" r="7" fill="url(#fk-accent)" />
      ) : (
        [0, 0.9].map((delay) => (
          <motion.circle
            key={delay}
            r="7"
            cx={176}
            cy="170"
            fill="url(#fk-accent)"
            filter="url(#fk-glow)"
            initial={{ cx: 176, opacity: 0 }}
            animate={{ cx: [176, 304], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay }}
          />
        ))
      )}
      <text x="240" y="148" fontSize="9" fill={SLATE} textAnchor="middle" fontFamily={MONO}>
        one ledger txn
      </text>
    </Frame>
  );
}

/* ── Confirmation: three rails converge on a match ── */
export function RailsArt() {
  const reduce = useReducedMotion();
  const rails = [
    { y: 74, label: 'Official mobile money', strong: true },
    { y: 170, label: 'Agent SMS forwarder', strong: true },
    { y: 266, label: 'Customer confirmation', strong: false },
  ];
  return (
    <Frame label="Evidence from three rails is reconciled against every open payment">
      {rails.map((r, i) => {
        const d = `M152 ${r.y} C 232 ${r.y}, 252 170, 314 170`;
        return (
          <g key={r.label}>
            {r.strong ? (
              <Flow d={d} delay={i * 0.35} reduce={reduce} />
            ) : (
              <path d={d} stroke={LINE} strokeWidth="2" fill="none" strokeDasharray="3 5" />
            )}
            <g filter="url(#fk-shadow)">
              <rect x="20" y={r.y - 22} width="132" height="44" rx="12" fill="url(#fk-sheen)" stroke={LINE} />
            </g>
            <circle cx="42" cy={r.y} r="6" fill={r.strong ? ACCENT : SLATE} />
            {!reduce && r.strong && (
              <motion.circle
                cx="42" cy={r.y} r={6} fill={ACCENT}
                initial={{ r: 6, opacity: 0.5 }}
                animate={{ r: [6, 15], opacity: [0.5, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: i * 0.5, ease: 'easeOut' }}
              />
            )}
            <text x="58" y={r.y + 4} fontSize="10" fontWeight="600" fill={INK}>{r.label}</text>
          </g>
        );
      })}

      {/* match node */}
      <circle cx="360" cy="170" r="74" fill="url(#fk-halo)" />
      <g filter="url(#fk-shadow)">
        <circle cx="360" cy="170" r="46" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      {!reduce && (
        <motion.circle
          cx="360" cy="170" r={34} fill="none" stroke={ACCENT} strokeWidth="2"
          initial={{ r: 34, opacity: 0.6 }}
          animate={{ r: [34, 46], opacity: [0.6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <circle cx="360" cy="170" r="30" fill="url(#fk-accent)" filter="url(#fk-glow)" />
      <motion.path
        d="M347 170 l9 9 l18 -20"
        stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"
        initial={reduce ? {} : { pathLength: 0 }}
        whileInView={reduce ? {} : { pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.5, ease: 'easeOut' }}
      />
      <text x="360" y="238" fontSize="11" fontWeight="700" fill={INK} textAnchor="middle">Matched</text>
      <text x="360" y="254" fontSize="9" fill={SLATE} textAnchor="middle" fontFamily={MONO}>exact amount</text>
    </Frame>
  );
}

/* ── Hosted checkout: a phone with the exact amount ── */
export function CheckoutArt() {
  const reduce = useReducedMotion();
  return (
    <Frame label="A hosted checkout page showing the exact taka amount to pay">
      <circle cx="240" cy="170" r="130" fill="url(#fk-halo)" />
      <g filter="url(#fk-shadow)">
        <rect x="150" y="24" width="180" height="292" rx="28" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      <path d="M150 52 a28 28 0 0 1 28 -28 h124 a28 28 0 0 1 28 28 v24 h-180 z" fill="url(#fk-accent)" />
      <rect x="212" y="34" width="56" height="5" rx="2.5" fill="#fff" fillOpacity="0.5" />
      <text x="240" y="64" fontSize="11" fontWeight="700" fill="#fff" textAnchor="middle">
        FastKesh checkout
      </text>

      <text x="172" y="112" fontSize="10" fill={SLATE}>Pay exactly</text>
      <text x="172" y="140" fontSize="25" fontWeight="800" fill={INK} fontFamily={MONO}>৳2,856.47</text>
      <text x="172" y="158" fontSize="9" fill={SLATE}>≈ $25.00 · expires in 29:41</text>

      {['bKash', 'Nagad', 'Rocket'].map((m, i) => (
        <g key={m}>
          <rect
            x="172" y={182 + i * 34} width="136" height="26" rx="8"
            fill={i === 0 ? WASH : '#fbfaf7'}
            stroke={i === 0 ? ACCENT : LINE}
          />
          <circle cx="188" cy={195 + i * 34} r="5" fill={i === 0 ? ACCENT : SLATE} />
          <text x="202" y={199 + i * 34} fontSize="10" fontWeight="600" fill={INK}>{m}</text>
        </g>
      ))}

      {/* confirming — a progress sweep rather than a blinking block */}
      <rect x="172" y="292" width="136" height="20" rx="8" fill={WASH} />
      {reduce ? (
        <rect x="172" y="292" width="136" height="20" rx="8" fill="url(#fk-accent)" />
      ) : (
        /* scaled, not width-animated: a transform keeps this off the SVG
           attribute path, which framer renders as undefined on first paint */
        <motion.rect
          x="172" y="292" width={136} height="20" rx="8" fill="url(#fk-accent)"
          style={{ transformOrigin: '172px 302px' }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: [0, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <text x="240" y="306" fontSize="9" fontWeight="700" fill="#fff" textAnchor="middle">Confirming…</text>
    </Frame>
  );
}

/* ── Settlement: USD balance → USDT / bank ── */
export function SettlementArt() {
  const reduce = useReducedMotion();
  return (
    <Frame label="A USD balance withdrawn as USDT on TRON or to a Bangladeshi bank">
      <Flow d="M174 152 C 240 152, 250 92, 320 92" reduce={reduce} />
      <Flow d="M174 188 C 240 188, 250 248, 320 248" delay={0.5} reduce={reduce} />

      <g filter="url(#fk-shadow)">
        <rect x="24" y="126" width="150" height="88" rx="16" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      <text x="42" y="158" fontSize="10" fill={SLATE}>Your balance</text>
      <text x="42" y="184" fontSize="22" fontWeight="800" fill={INK} fontFamily={MONO}>$12,505</text>

      {/* USDT */}
      <g filter="url(#fk-shadow)">
        <rect x="320" y="56" width="136" height="74" rx="14" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      <circle cx="344" cy="93" r="13" fill="url(#fk-accent)" filter="url(#fk-glow)" />
      <text x="344" y="98" fontSize="11" fontWeight="800" fill="#fff" textAnchor="middle">₮</text>
      <text x="366" y="88" fontSize="11" fontWeight="700" fill={INK}>USDT</text>
      <text x="366" y="103" fontSize="9" fill={SLATE} fontFamily={MONO}>TRON · self-custody</text>

      {/* bank */}
      <g filter="url(#fk-shadow)">
        <rect x="320" y="212" width="136" height="74" rx="14" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      <rect x="332" y="236" width="26" height="24" rx="4" fill={WASH} stroke={ACCENT} />
      <path d="M332 243 h26 M341 236 v24 M349 236 v24" stroke={ACCENT} strokeWidth="1.6" />
      <text x="368" y="244" fontSize="11" fontWeight="700" fill={INK}>BDT bank</text>
      <text x="368" y="259" fontSize="9" fill={SLATE} fontFamily={MONO}>local transfer</text>
    </Frame>
  );
}

/* ── Ledger: append-only double entry ──
   Rendered dark: this one sits inside the ink "Integrity" section. */
export function LedgerArt() {
  const reduce = useReducedMotion();
  const rows: [string, string, string][] = [
    ['Customer payment received', '+ ৳2,856', 'agent'],
    ['Principal settlement', '− $25.00', 'agent'],
    ['Merchant payout', '+ $24.50', 'merchant'],
    ['Agent commission', '+ $0.015', 'agent'],
    ['Platform fee', '+ $0.035', 'platform'],
  ];
  return (
    <Frame label="Every balance is the running total of an append-only, double-entry ledger">
      <g filter="url(#fk-shadow)">
        <rect x="60" y="28" width="360" height="284" rx="18" fill="url(#fk-ink)" />
      </g>
      <rect x="60" y="28" width="360" height="284" rx="18" fill="none" stroke="#fff" strokeOpacity="0.10" />

      <circle cx="84" cy="56" r="4" fill={ACCENT} filter="url(#fk-glow)" />
      <text x="98" y="60" fontSize="11" fontWeight="800" fill="#fff" fontFamily={MONO}>
        txn 10432
      </text>
      <text x="396" y="60" fontSize="9" fill={ACCENT} textAnchor="end" fontFamily={MONO}>ATOMIC</text>
      <line x1="84" y1="74" x2="396" y2="74" stroke="#fff" strokeOpacity="0.12" />

      {rows.map((r, i) => {
        const y = 100 + i * 40;
        const debit = r[1].trim().startsWith('−');
        return (
          <motion.g
            key={r[0]}
            initial={reduce ? {} : { opacity: 0, x: -12 }}
            whileInView={reduce ? {} : { opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.12 + i * 0.1, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <circle cx="92" cy={y} r="3" fill={debit ? '#f87171' : ACCENT} />
            <text x="106" y={y + 4} fontSize="10.5" fill="#e8e6e1">{r[0]}</text>
            <text
              x="396" y={y + 4} fontSize="10.5" fontWeight="700" fontFamily={MONO}
              fill={debit ? '#f87171' : ACCENT_L} textAnchor="end"
            >
              {r[1]}
            </text>
            <text x="106" y={y + 17} fontSize="8" fill="#8b8f94" fontFamily={MONO}>{r[2]}</text>
            <line x1="92" y1={y + 25} x2="396" y2={y + 25} stroke="#fff" strokeOpacity="0.06" />
          </motion.g>
        );
      })}

      <motion.text
        x="84" y="298" fontSize="9" fill="#8b8f94" fontFamily={MONO}
        initial={reduce ? {} : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 0.75 }}
      >
        committed — all of it, or none
      </motion.text>
    </Frame>
  );
}

/* ── Coverage: Bangladesh, USD in / taka out ── */
export function CoverageArt() {
  const reduce = useReducedMotion();
  const pins: [number, number, string][] = [
    [212, 110, 'bKash'],
    [178, 175, 'Nagad'],
    [244, 210, 'Rocket'],
  ];
  return (
    <Frame label="Bangladesh coverage — USD in, taka to the customer">
      <path
        d="M196 40 C 250 44, 300 70, 300 120 C 300 150, 280 165, 296 200 C 308 228, 300 270, 250 292 C 205 312, 150 300, 140 250 C 132 210, 160 195, 150 160 C 142 128, 150 70, 196 40 Z"
        fill="url(#fk-accent-soft)"
        stroke={ACCENT}
        strokeWidth="2"
      />
      {pins.map(([x, y, l], i) => (
        <g key={l}>
          {!reduce && (
            <motion.circle
              cx={x} cy={y} r={6} fill={ACCENT}
              initial={{ r: 6, opacity: 0.45 }}
              animate={{ r: [6, 19], opacity: [0.45, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.6, ease: 'easeOut' }}
            />
          )}
          <circle cx={x} cy={y} r="5.5" fill="url(#fk-accent)" filter="url(#fk-glow)" />
          <text x={x + 13} y={y + 4} fontSize="10" fontWeight="600" fill={INK}>{l}</text>
        </g>
      ))}

      <g filter="url(#fk-shadow)">
        <rect x="20" y="150" width="70" height="40" rx="10" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      <text x="55" y="168" fontSize="9" fill={SLATE} textAnchor="middle">You send</text>
      <text x="55" y="183" fontSize="13" fontWeight="800" fill={INK} textAnchor="middle" fontFamily={MONO}>USD</text>
      <Flow d="M92 170 H138" reduce={reduce} />

      <g filter="url(#fk-shadow)">
        <rect x="392" y="150" width="70" height="40" rx="10" fill="url(#fk-sheen)" stroke={LINE} />
      </g>
      <text x="427" y="168" fontSize="9" fill={SLATE} textAnchor="middle">They pay</text>
      <text x="427" y="183" fontSize="13" fontWeight="800" fill={INK} textAnchor="middle" fontFamily={MONO}>৳ BDT</text>
      <Flow d="M302 170 H390" delay={0.4} reduce={reduce} />
    </Frame>
  );
}
