import { motion, useReducedMotion } from 'framer-motion';
import { ArtDefs } from './illustrations';

/* Pricing-page illustrations. Numbers are illustrative and match the
   worked example on the page (a $25 payment, 2% spread, 90 / 3 / 7 split). */

const BLUE = '#0fa968';
const INK = '#0c0d0e';
const SLATE = '#94a3b8';
const LINE = '#e6e4de';
const WASH = '#e7f6ee';
const OK = '#0fa968';
const GREEN = '#8fd14f';
const AMBER = '#d97706';
const RED = '#dc2626';

const grow = (reduce: boolean | null, delay = 0) =>
  reduce
    ? {}
    : {
        initial: { scaleX: 0 },
        whileInView: { scaleX: 1 },
        viewport: { once: true },
        transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] as const },
      };

/* ── Hero: the $25 broken into base + spread, spread split three ways ── */
export function SpreadBarArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 250" role="img" aria-label="A $25 payment: most of it is your payout, the small spread is split between a rebate to you, the agent, and the platform" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      <text x="20" y="30" fontSize="11" fontWeight="700" fill={SLATE}>A $25.00 payment</text>

      {/* main bar */}
      <motion.rect x="20" y="42" width="340" height="34" rx="8" fill={BLUE} style={{ transformOrigin: '20px 0' }} {...grow(reduce)} />
      <motion.rect x="360" y="42" width="100" height="34" rx="8" fill={AMBER} style={{ transformOrigin: '360px 0' }} {...grow(reduce, 0.25)} />
      <text x="30" y="64" fontSize="11" fontWeight="800" fill="#fff">Your payout · $24.50</text>
      <text x="410" y="64" fontSize="10" fontWeight="800" fill="#fff" textAnchor="middle">spread</text>
      <text x="410" y="92" fontSize="9" fill={SLATE} textAnchor="middle">$0.50 · 2%</text>

      {/* bracket down to the split */}
      <path d="M360 100 v10 H460 v-10 M410 110 v12" stroke={LINE} strokeWidth="1.5" fill="none" />

      {/* the spread, split 90 / 3 / 7 */}
      <text x="20" y="150" fontSize="11" fontWeight="700" fill={SLATE}>Where the spread goes</text>
      <motion.rect x="20" y="162" width="290" height="26" rx="6" fill={GREEN} style={{ transformOrigin: '20px 0' }} {...grow(reduce, 0.4)} />
      <motion.rect x="314" y="162" width="14" height="26" rx="4" fill={BLUE} style={{ transformOrigin: '314px 0' }} {...grow(reduce, 0.5)} />
      <motion.rect x="332" y="162" width="30" height="26" rx="4" fill={SLATE} style={{ transformOrigin: '332px 0' }} {...grow(reduce, 0.55)} />
      <text x="30" y="179" fontSize="10" fontWeight="800" fill="#14532d">Rebated to you · $0.45</text>

      <g fontSize="9" fill={SLATE}>
        <circle cx="24" cy="212" r="4" fill={GREEN} /><text x="34" y="216">You keep 90% of the spread</text>
        <circle cx="200" cy="212" r="4" fill={BLUE} /><text x="210" y="216">Agent 3%</text>
        <circle cx="280" cy="212" r="4" fill={SLATE} /><text x="290" y="216">FastKesh 7%</text>
      </g>
      <text x="20" y="240" fontSize="11" fontWeight="800" fill={INK}>Net cost ≈ $0.05 — you’re credited $24.95</text>
    </svg>
  );
}

/* ── Waterfall: $25 → −spread → +rebate → $24.95 ── */
export function WaterfallArt() {
  const reduce = useReducedMotion();
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { scaleY: 0 },
          whileInView: { scaleY: 1 },
          viewport: { once: true },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
        };
  return (
    <svg viewBox="0 0 420 220" role="img" aria-label="Waterfall: a $25 payment, minus a 50-cent spread, plus a 45-cent rebate, credits $24.95" className="mx-auto block h-auto w-full max-w-[420px]">
      <ArtDefs />
      <line x1="20" y1="170" x2="400" y2="170" stroke={LINE} strokeWidth="1.5" />

      <motion.rect x="30" y="40" width="70" height="130" rx="6" fill={BLUE} style={{ transformOrigin: '0 170px' }} {...rise(0)} />
      <text x="65" y="30" fontSize="10" fontWeight="800" fill={INK} textAnchor="middle">$25.00</text>
      <text x="65" y="190" fontSize="9" fill={SLATE} textAnchor="middle">created</text>

      <motion.rect x="140" y="40" width="70" height="14" rx="4" fill={AMBER} style={{ transformOrigin: '0 54px' }} {...rise(0.25)} />
      <text x="175" y="30" fontSize="10" fontWeight="800" fill={AMBER} textAnchor="middle">−$0.50</text>
      <text x="175" y="190" fontSize="9" fill={SLATE} textAnchor="middle">spread</text>

      <motion.rect x="250" y="42" width="70" height="12" rx="4" fill={GREEN} style={{ transformOrigin: '0 54px' }} {...rise(0.45)} />
      <text x="285" y="30" fontSize="10" fontWeight="800" fill={OK} textAnchor="middle">+$0.45</text>
      <text x="285" y="190" fontSize="9" fill={SLATE} textAnchor="middle">rebate</text>

      <motion.rect x="345" y="42" width="55" height="128" rx="6" fill={INK} style={{ transformOrigin: '0 170px' }} {...rise(0.65)} />
      <text x="372" y="32" fontSize="11" fontWeight="900" fill={INK} textAnchor="middle">$24.95</text>
      <text x="372" y="190" fontSize="9" fill={INK} textAnchor="middle">credited</text>

      <path d="M100 40 H140 M210 54 H250 M320 54 H345" stroke={SLATE} strokeWidth="1.5" strokeDasharray="3 3" />
    </svg>
  );
}

/* ── Fee-stack comparison: typical gateway vs FastKesh ── */
export function FeeStackArt() {
  const reduce = useReducedMotion();
  const typical = ['Setup fee', 'Monthly fee', 'Per-txn %', 'Per-txn flat', 'FX markup', 'Payout fee'];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="card">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400">A typical gateway</div>
        <div className="mt-4 space-y-2">
          {typical.map((t, i) => (
            <motion.div
              key={t}
              className="flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-700"
              initial={reduce ? false : { opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07, duration: 0.35 }}
            >
              <span className="text-red-400" style={{ color: RED }}>+</span>
              {t}
            </motion.div>
          ))}
        </div>
      </div>
      <div className="card flex flex-col">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400">FastKesh</div>
        <motion.div
          className="mt-4 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold"
          style={{ background: '#ecfdf5', color: '#14532d' }}
          initial={reduce ? false : { opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5, duration: 0.4 }}
        >
          <span style={{ color: OK }}>✓</span>
          A spread on the FX rate
        </motion.div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Most of that spread is rebated to you at settlement. Nothing else — no setup, no monthly,
          no per-transaction card fee.
        </p>
        <div className="mt-auto pt-4">
          <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
            One line
          </span>
        </div>
      </div>
    </div>
  );
}

/* ── small glyphs for the included / not-charged lists ── */
type G = { className?: string };
export const IncludedGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    <circle cx="20" cy="20" r="15" fill="#ecfdf5" />
    <path d="M13 20l5 5 9-11" stroke={OK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const NotChargedGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className}>
      <ArtDefs />
    <circle cx="20" cy="20" r="15" fill={WASH} />
    <path d="M14 20h12" stroke={SLATE} strokeWidth="3" strokeLinecap="round" />
  </svg>
);
