import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import { Caption, Card, Coin, Illustrative, Mover, Show, Stage, Tick, Txt } from './kit';

/*
 * Pricing page. Numbers match the worked example on the page: base 112.00,
 * 2% spread → 114.24; a $25.00 payment; $0.50 spread; $0.45 rebated
 * (90%), $0.015 to the agent (3%), $0.035 to FastKesh (7%); $24.95 credited.
 */

/* ── Hero ─────────────────────────────────────────────────────────────────
   "FastKesh makes its margin the same way a currency exchange does — a small
   spread on the rate. Most of it comes back to you at settlement." */
const BOARD_STEPS = [
  'A currency exchange earns on the gap between rates',
  'FastKesh quotes the same way: base + 2%',
  'On a $25.00 payment, that gap is $0.50',
  'Most of it comes back to you at settlement',
] as const;

export function RateBoardArt() {
  const { ref, phase } = useStory([2600, 2400, 2400, 3200]);
  return (
    <Stage svgRef={ref} w={480} h={330} label="Like a currency exchange, FastKesh earns a small spread between the base rate, 112.00, and the rate it quotes, 114.24. On a $25.00 payment the spread is $0.50, and $0.45 of it comes back to you at settlement.">
      {/* the exchange board */}
      <rect x={14} y={14} width={452} height={132} rx={14} fill={C.term} />
      <Txt x={32} y={40} s={9} w={800} c="#94a3b8" letterSpacing="0.08em">USD → BDT</Txt>
      <Illustrative x={384} y={28} />
      {[
        { y: 76, l: 'Base rate', v: '112.00', c: '#e2e8f0', hot: phase === 0 },
        { y: 118, l: phase >= 1 ? 'FastKesh quote' : 'Quoted rate', v: '114.24', c: '#fbbf24', hot: phase >= 0 },
      ].map((r) => (
        <g key={r.y}>
          <Txt x={32} y={r.y} s={11} w={600} c="#94a3b8">{r.l}</Txt>
          {r.v.split('').map((d, i) => (
            <g key={i}>
              <rect x={206 + i * 26} y={r.y - 24} width={22} height={32} rx={4} fill="#1e293b" />
              <Txt x={217 + i * 26} y={r.y} s={20} w={800} c={r.c} a="middle" mono>{d}</Txt>
            </g>
          ))}
        </g>
      ))}
      <path d="M376 58 h12 v52 h-12" fill="none" stroke="#fbbf24" strokeWidth={1.5} />
      <Txt x={396} y={88} s={10} w={800} c="#fbbf24">+2%</Txt>
      <Txt x={396} y={102} s={8} w={600} c="#94a3b8">spread</Txt>

      {/* the payment */}
      <Show on={phase >= 1}>
        <Card x={14} y={162} w={452} h={50} r={12} />
        <Txt x={30} y={192} s={11} w={700}>$25.00 × 114.24 =</Txt>
        <Txt x={156} y={192} s={13} w={800} c={C.taka}>৳2,856</Txt>
        <Txt x={226} y={192} s={9} w={600} c={C.muted}>the customer pays</Txt>
      </Show>
      <Show on={phase >= 2}>
        <rect x={340} y={172} width={112} height={30} rx={15} fill={C.amberSoft} stroke="#fcd9a8" />
        <Txt x={396} y={191.5} s={10.5} w={800} c={C.amber} a="middle">spread $0.50</Txt>
      </Show>

      {/* most of it comes back */}
      <Show on={phase >= 3}>
        <Card x={14} y={224} w={300} h={50} r={12} lift />
        <Coin x={38} y={249} r={11} kind="usd" />
        <Txt x={58} y={245} s={10} w={800} c={C.ok}>+$0.45 back to you</Txt>
        <Txt x={58} y={262} s={8.5} w={600} c={C.muted}>rebated at settlement · 90%</Txt>
        <Txt x={452} y={244} s={9} w={600} c={C.muted} a="end">you’re credited</Txt>
        <Txt x={452} y={266} s={17} w={900} a="end">$24.95</Txt>
      </Show>
      {phase === 3 && (
        <Mover path={[[396, 202], [300, 220], [38, 249]]} dur={1.2}>
          <Coin r={9} kind="usd" />
        </Mover>
      )}

      <Caption x={14} y={288} w={452} steps={BOARD_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── The maths ────────────────────────────────────────────────────────────
   "…the customer is quoted the base rate plus a spread. … At settlement,
   most of the spread is rebated to your balance. What remains is shared
   between the local agent … and FastKesh. With the standard split your net
   cost is around a tenth of the spread." */
const MATH_STEPS = [
  'You create a $25.00 payment',
  'The spread: $0.50',
  'Rebated to your balance: +$0.45',
  'Net cost ≈ a tenth of the spread',
] as const;

export function WaterfallArt() {
  const { ref, phase } = useStory([1800, 2000, 2200, 3400]);
  const base = 230;
  const scale = 7.6; // px per $1 (so $25 ≈ 190px)
  const bar = (x: number, top: number, h: number, fill: string, on: boolean) => (
    <motion.rect
      x={x}
      width={64}
      rx={6}
      fill={fill}
      initial={false}
      animate={{ y: on ? top : base, height: on ? h : 0 }}
      transition={{ duration: phase === 0 ? 0.6 : 0.7, ease: [0.22, 1, 0.36, 1] }}
    />
  );
  const top25 = base - 25 * scale;
  return (
    <Stage svgRef={ref} w={430} h={330} maxW={440} label="Waterfall: a $25.00 payment, a 50-cent spread, 45 cents of it rebated to you, $24.95 credited; the remaining 5 cents — about a tenth of the spread — is shared between the agent and FastKesh.">
      <line x1={14} y1={base} x2={416} y2={base} stroke={C.line} strokeWidth={1.5} />
      {bar(24, top25, 25 * scale, C.blue, phase >= 0)}
      <Txt x={56} y={top25 - 8} s={10.5} w={800} a="middle">$25.00</Txt>
      <Txt x={56} y={base + 18} s={9} w={600} c={C.muted} a="middle">created</Txt>

      {bar(124, top25, 0.5 * scale * 6, C.amber, phase >= 1)}
      <Show on={phase >= 1}><Txt x={156} y={top25 - 8} s={10.5} w={800} c={C.amber} a="middle">−$0.50</Txt></Show>
      <Txt x={156} y={base + 18} s={9} w={600} c={C.muted} a="middle">spread</Txt>
      <Txt x={206} y={base - 6} s={7.5} w={600} c={C.faint} a="middle">small bars ×6</Txt>

      {bar(224, top25 + 0.05 * scale * 6, 0.45 * scale * 6, C.takaBright, phase >= 2)}
      <Show on={phase >= 2}><Txt x={256} y={top25 - 8} s={10.5} w={800} c={C.ok} a="middle">+$0.45</Txt></Show>
      <Txt x={256} y={base + 18} s={9} w={600} c={C.muted} a="middle">rebated</Txt>

      {bar(324, top25 + 0.05 * scale * 6, 24.95 * scale - 0.05 * scale * 6, C.ink, phase >= 2)}
      <Show on={phase >= 2}><Txt x={356} y={top25 - 8} s={11} w={900} a="middle">$24.95</Txt></Show>
      <Txt x={356} y={base + 18} s={9} w={700} a="middle">credited</Txt>
      <path d={`M88 ${top25} H124 M188 ${top25 + 3} H224 M288 ${top25 + 3} H324`} stroke={C.faint} strokeWidth={1.2} strokeDasharray="3 3" />

      <Show on={phase >= 3}>
        <rect x={14} y={252} width={402} height={30} rx={10} fill={C.panel} stroke={C.line} />
        <Txt x={28} y={271} s={9.5} w={700}>Net cost $0.05</Txt>
        <Txt x={120} y={271} s={9} w={600} c={C.muted}>= agent $0.015 + FastKesh $0.035 · a tenth of the spread</Txt>
      </Show>

      <Caption x={14} y={292} w={402} steps={MATH_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── One line, not a page of line items ──────────────────────────────────
   "Compare it to a card-first gateway's pricing sheet." */
const TYPICAL = ['Setup fee', 'Monthly fee', 'Per-transaction %', 'Per-transaction flat fee', 'FX markup', 'Payout fee', 'Chargeback fee'];

export function FeeStackArt() {
  const { ref, phase } = useStory([1600, 1600, 1800, 3400]);
  const printed = phase === 0 ? 2 : phase === 1 ? 4 : TYPICAL.length;
  return (
    <Stage svgRef={ref} w={640} h={300} maxW={760} label="A card-first gateway's pricing sheet lists setup, monthly, per-transaction, FX, payout and chargeback fees; FastKesh's has one line: a spread on the FX rate, mostly rebated.">
      {/* the typical receipt */}
      <Txt x={24} y={26} s={9} w={800} c={C.faint} letterSpacing="0.06em">A CARD-FIRST GATEWAY</Txt>
      <motion.path
        initial={false}
        animate={{ d: `M20 36 H300 V${60 + printed * 30} l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 Z` }}
        transition={{ duration: 0.5 }}
        fill={C.card}
        stroke={C.line}
      />
      {TYPICAL.map((t, i) => (
        <Show key={t} on={i < printed} dy={-6}>
          <Txt x={40} y={62 + i * 30} s={11} w={600} c={C.text}>{t}</Txt>
          <Txt x={284} y={62 + i * 30} s={11} w={800} c={C.red} a="end">+</Txt>
          <line x1={40} y1={72 + i * 30} x2={284} y2={72 + i * 30} stroke={C.line} strokeDasharray="2 3" />
        </Show>
      ))}

      {/* FastKesh's */}
      <Txt x={344} y={26} s={9} w={800} c={C.blue} letterSpacing="0.06em">FASTKESH</Txt>
      <path d="M340 36 H620 V110 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 Z" fill={C.card} stroke={C.blueMid} />
      <Txt x={360} y={66} s={11.5} w={800}>A spread on the FX rate</Txt>
      <Txt x={360} y={86} s={9.5} w={600} c={C.ok}>most of it rebated to you</Txt>
      <Tick x={600} y={62} r={10} on={phase >= 3} />
      <Show on={phase >= 3}>
        <Txt x={360} y={160} s={22} w={900} c={C.ink}>That’s the whole sheet.</Txt>
        <Txt x={360} y={184} s={10.5} w={600} c={C.muted}>No setup, monthly or card fees. No minimums.</Txt>
      </Show>
    </Stage>
  );
}

/* ── small glyphs for the included / not-charged lists ── */
type G = { className?: string };
export const IncludedGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <circle cx="20" cy="20" r="15" fill={C.okSoft} />
    <path d="M13 20l5 5 9-11" stroke={C.ok} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const NotChargedGlyph = ({ className }: G) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <circle cx="20" cy="20" r="15" fill={C.blueSoft} />
    <path d="M14 20h12" stroke={C.faint} strokeWidth="3" strokeLinecap="round" />
  </svg>
);
