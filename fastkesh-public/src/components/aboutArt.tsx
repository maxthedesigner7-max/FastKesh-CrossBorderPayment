import { motion, useReducedMotion } from 'framer-motion';
import { ArtDefs } from './illustrations';

const BLUE = '#0fa968';
const INK = '#0c0d0e';
const SLATE = '#94a3b8';
const LINE = '#e6e4de';
const WASH = '#e7f6ee';
const OK = '#0fa968';
const GREEN = '#8fd14f';
const RED = '#dc2626';

/* ── Hero: money pre-positioned on both sides, only a token crosses ── */
export function PrepositionArt() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 480 260" role="img" aria-label="USD is held abroad and taka in Bangladesh; only a ledger entry crosses between them" className="mx-auto block h-auto w-full max-w-[480px]">
      <ArtDefs />
      {/* left vault: USD abroad */}
      <g filter="none">
        <rect x="20" y="70" width="150" height="120" rx="16" fill="#fff" stroke={LINE} strokeWidth="2" filter="url(#fk-shadow)" />
        <rect x="20" y="70" width="150" height="30" rx="16" fill={WASH} />
        <text x="95" y="90" fontSize="10" fontWeight="800" fill={BLUE} textAnchor="middle">Abroad</text>
        <text x="95" y="132" fontSize="20" fontWeight="900" fill={INK} textAnchor="middle">USD</text>
        <text x="95" y="152" fontSize="9" fill={SLATE} textAnchor="middle">agent float, pre-funded</text>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={40 + i * 30} y="164" width="20" height="14" rx="3" fill={i < 2 ? BLUE : WASH} />
        ))}
      </g>

      {/* right vault: taka in BD */}
      <g>
        <rect x="310" y="70" width="150" height="120" rx="16" fill="#fff" stroke={LINE} strokeWidth="2" filter="url(#fk-shadow)" />
        <rect x="310" y="70" width="150" height="30" rx="16" fill="#ecfdf5" />
        <text x="385" y="90" fontSize="10" fontWeight="800" fill="#14532d" textAnchor="middle">Bangladesh</text>
        <text x="385" y="132" fontSize="20" fontWeight="900" fill={INK} textAnchor="middle">৳ BDT</text>
        <text x="385" y="152" fontSize="9" fill={SLATE} textAnchor="middle">paid to the agent locally</text>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={330 + i * 30} y="164" width="20" height="14" rx="3" fill={GREEN} />
        ))}
      </g>

      {/* the thin bridge — only a ledger token crosses */}
      <path d="M170 130 H310" stroke={LINE} strokeWidth="2" strokeDasharray="5 6" />
      <text x="240" y="118" fontSize="9" fill={SLATE} textAnchor="middle">one ledger entry</text>
      <text x="240" y="214" fontSize="9" fill={SLATE} textAnchor="middle">no real money crosses in real time</text>
      {reduce ? (
        <circle cx="240" cy="130" r="7" fill={BLUE} />
      ) : (
        <motion.circle cx={170}
          cy="130" r="7" fill={BLUE}
          initial={{ cx: 170 }}
          animate={{ cx: [170, 310, 310, 170] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', times: [0, 0.4, 0.6, 1] }}
        />
      )}
    </svg>
  );
}

/* ── principle glyphs (44×44) ── */
type G = { className?: string };
export const NarrowGlyph = ({ className }: G) => (
  <svg viewBox="0 0 44 44" className={className}>
      <ArtDefs />
    <circle cx="22" cy="20" r="13" fill="none" stroke={LINE} strokeWidth="2" />
    <path d="M22 20l0 14" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
    <circle cx="22" cy="20" r="5" fill={BLUE} />
  </svg>
);
export const NoInventedGlyph = ({ className }: G) => (
  <svg viewBox="0 0 44 44" className={className}>
      <ArtDefs />
    <path d="M8 32l8-10 6 5 10-14" stroke={SLATE} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
    <path d="M10 12L34 34" stroke={RED} strokeWidth="3" strokeLinecap="round" />
  </svg>
);
export const ProvableGlyph = ({ className }: G) => (
  <svg viewBox="0 0 44 44" className={className}>
      <ArtDefs />
    {[0, 1, 2].map((i) => <rect key={i} x="8" y={9 + i * 8} width="20" height="5" rx="2.5" fill={WASH} />)}
    <text x="34" y="34" fontSize="13" fontWeight="900" fill={BLUE} textAnchor="middle">Σ</text>
    <path d="M8 34h18" stroke={BLUE} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/* ── Compliance: categories filtered ── */
export function ComplianceArt() {
  const reduce = useReducedMotion();
  const rows = [
    { label: 'SaaS · digital goods · marketplaces', ok: true },
    { label: 'Gambling · betting · casinos', ok: false },
    { label: 'Adult content', ok: false },
    { label: 'Unlicensed forex · crypto exchange', ok: false },
    { label: 'Unlicensed lending', ok: false },
  ];
  return (
    <div className="card-soft">
      <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Who we onboard</div>
      <div className="mt-4 space-y-2">
        {rows.map((r, i) => (
          <motion.div
            key={r.label}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm"
            style={{ background: r.ok ? '#ecfdf5' : '#f8fafc' }}
            initial={reduce ? false : { opacity: 0, x: -8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.07, duration: 0.35 }}
          >
            <span
              className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-black text-white"
              style={{ background: r.ok ? OK : '#cbd5e1' }}
            >
              {r.ok ? '✓' : '×'}
            </span>
            <span className={r.ok ? 'font-semibold text-slate-800' : 'text-slate-400 line-through'}>
              {r.label}
            </span>
          </motion.div>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500">Screened at application time, before an account exists.</p>
    </div>
  );
}
