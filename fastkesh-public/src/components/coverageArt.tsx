import { motion, useReducedMotion } from 'framer-motion';
import { ArtDefs } from './illustrations';

const BLUE = '#0fa968';
const INK = '#0c0d0e';
const SLATE = '#94a3b8';
const LINE = '#e6e4de';
const WASH = '#e7f6ee';
const OK = '#0fa968';
const GREEN = '#8fd14f';

/* ── Hero: a shallow multi-country footprint vs one deep market ── */
export function OneMarketArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label="Rather than a thin footprint across many countries, FastKesh covers Bangladesh deeply" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      {/* shallow grid */}
      <text x="16" y="26" fontSize="11" fontWeight="700" fill={SLATE}>Thin, everywhere</text>
      {Array.from({ length: 20 }).map((_, i) => {
        const c = i % 5;
        const r = Math.floor(i / 5);
        return (
          <circle
            key={i}
            cx={30 + c * 34}
            cy={50 + r * 34}
            r="11"
            fill="none"
            stroke={LINE}
            strokeWidth="2"
          />
        );
      })}
      {[2, 7, 13].map((i) => {
        const c = i % 5;
        const r = Math.floor(i / 5);
        return <circle key={i} cx={30 + c * 34} cy={50 + r * 34} r="4" fill={SLATE} opacity="0.5" />;
      })}
      <text x="16" y="212" fontSize="9" fill={SLATE}>many corridors, none owned</text>

      <line x1="240" y1="24" x2="240" y2="230" stroke={LINE} />

      {/* deep market */}
      <text x="270" y="26" fontSize="11" fontWeight="700" fill={INK}>Deep, one place</text>
      <motion.g
        initial={reduce ? {} : { scale: 0.9, opacity: 0 }}
        whileInView={reduce ? {} : { scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.2 }}
        style={{ transformOrigin: '360px 130px' }}
      >
        <path
          d="M330 46 C 386 50, 424 78, 420 122 C 418 150, 400 160, 414 196 C 424 224, 404 258, 356 262 C 314 266, 280 244, 286 200 C 290 168, 312 156, 306 122 C 300 88, 292 52, 330 46 Z"
          fill={WASH}
          stroke={BLUE}
          strokeWidth="2"
        />
        {[
          [352, 108],
          [326, 160],
          [378, 190],
        ].map(([x, y], i) => (
          <g key={i}>
            {!reduce && (
              <motion.circle
                cx={x} cy={y} r="6" fill={BLUE}
                animate={{ r: [6, 16], opacity: [0.4, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.5 }}
              />
            )}
            <circle cx={x} cy={y} r="5" fill={BLUE} />
          </g>
        ))}
        <g transform="translate(300 224)">
          <circle r="9" fill={OK} />
          <path d="M-4 0l3 3 6-7" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </motion.g>
      <text x="270" y="252" fontSize="9" fill={SLATE}>bKash · Nagad · Rocket · agent SMS</text>
    </svg>
  );
}

/* ── USD in, FX in the middle, taka out ── */
export function CurrencyLoopArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 200" role="img" aria-label="You price in USD; the customer pays in taka; FastKesh does the conversion" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <g filter="none">
        <rect x="20" y="72" width="110" height="56" rx="12" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
        <text x="75" y="98" fontSize="10" fill={SLATE} textAnchor="middle">You price in</text>
        <text x="75" y="118" fontSize="18" fontWeight="800" fill={INK} textAnchor="middle">USD</text>
      </g>
      <circle cx="240" cy="100" r="40" fill={WASH} stroke={BLUE} strokeWidth="2" />
      <text x="240" y="96" fontSize="10" fontWeight="700" fill={BLUE} textAnchor="middle">FX</text>
      <text x="240" y="110" fontSize="8" fill={SLATE} textAnchor="middle">base + spread</text>

      <path d="M130 100 H196" stroke={BLUE} strokeWidth="2.5" markerEnd="url(#cov-arr)" />
      <path d="M284 100 H350" stroke={GREEN} strokeWidth="2.5" markerEnd="url(#cov-arr-g)" />
      <defs>
        <marker id="cov-arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={BLUE} /></marker>
        <marker id="cov-arr-g" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={GREEN} /></marker>
      </defs>

      <rect x="350" y="72" width="110" height="56" rx="12" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
      <text x="405" y="98" fontSize="10" fill={SLATE} textAnchor="middle">Customer pays</text>
      <text x="405" y="118" fontSize="18" fontWeight="800" fill={INK} textAnchor="middle">৳ BDT</text>

      {!reduce && (
        <motion.circle cx={132}
          cy="100" r="5" fill={BLUE}
          initial={{ cx: 132 }}
          animate={{ cx: [132, 194] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeIn', repeatDelay: 0.8 }}
        />
      )}
    </svg>
  );
}

/* ── Balance splits to USDT / bank ── */
export function SettlePathsArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 220" role="img" aria-label="Your USD balance settles as USDT on TRON or to a Bangladeshi bank" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <rect x="20" y="88" width="120" height="52" rx="12" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
      <text x="34" y="110" fontSize="9" fill={SLATE}>Your balance</text>
      <text x="34" y="130" fontSize="16" fontWeight="800" fill={INK}>$12,505</text>

      <path d="M140 108 C 210 108, 220 52, 300 52" stroke={LINE} strokeWidth="2" fill="none" />
      <path d="M140 122 C 210 122, 220 176, 300 176" stroke={LINE} strokeWidth="2" fill="none" />

      <g>
        <rect x="300" y="28" width="160" height="52" rx="12" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
        <circle cx="324" cy="54" r="12" fill={GREEN} />
        <text x="324" y="58" fontSize="10" fontWeight="800" fill="#14532d" textAnchor="middle">₮</text>
        <text x="344" y="50" fontSize="11" fontWeight="700" fill={INK}>USDT · TRON</text>
        <text x="344" y="64" fontSize="9" fill={SLATE}>to an address you control</text>
      </g>
      <g>
        <rect x="300" y="150" width="160" height="52" rx="12" fill="#fff" stroke={LINE} filter="url(#fk-shadow)" />
        <rect x="314" y="166" width="22" height="20" rx="3" fill={WASH} stroke={BLUE} />
        <path d="M314 172h22M322 166v20M328 166v20" stroke={BLUE} strokeWidth="1.4" />
        <text x="346" y="172" fontSize="11" fontWeight="700" fill={INK}>BDT bank</text>
        <text x="346" y="186" fontSize="9" fill={SLATE}>local transfer, agent-fulfilled</text>
      </g>

      {!reduce && (
        <>
          <motion.circle cx={150} cy={108} r="4" fill={BLUE} initial={{ cx: 150, cy: 108 }} animate={{ cx: [150, 300], cy: [108, 52] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }} />
          <motion.circle cx={150} cy={122} r="4" fill={BLUE} initial={{ cx: 150, cy: 122 }} animate={{ cx: [150, 300], cy: [122, 176] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6, delay: 0.9 }} />
        </>
      )}
    </svg>
  );
}

/* ── fallback glyph for the agent-SMS rail card ── */
export const SmsGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    <rect x="6" y="8" width="24" height="16" rx="5" fill={WASH} />
    <path d="M12 24l-4 6 9-3z" fill={WASH} />
    <circle cx="13" cy="16" r="1.6" fill={BLUE} />
    <circle cx="18" cy="16" r="1.6" fill={BLUE} />
    <circle cx="23" cy="16" r="1.6" fill={BLUE} />
  </svg>
);
