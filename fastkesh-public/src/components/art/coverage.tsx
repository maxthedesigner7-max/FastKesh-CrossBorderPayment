import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import { Caption, Card, Chip, Coin, Lock, Mover, Person, Show, Stage, Txt, Wire } from './kit';

/* Coverage page illustrations. */

/* ── Hero ─────────────────────────────────────────────────────────────────
   "FastKesh covers Bangladesh — deeply. Rather than a shallow footprint across
   many countries, everything is built around how money actually moves here." */
const MARKET_STEPS = [
  'Elsewhere: many countries, one thin layer each',
  'Bangladesh: bKash, Nagad and Rocket gateways',
  '…a local agent network and the SMS rail',
  '…bank payouts, and taka to the paisa',
] as const;

const LAYERS = [
  { t: 'bKash · Nagad · Rocket', c: '#e2136e', at: 1 },
  { t: 'Agent wallets, cash in taka', c: C.taka, at: 2 },
  { t: 'SMS forwarder rail', c: '#6fbf3f', at: 2 },
  { t: 'Local bank payouts', c: C.blue, at: 3 },
  { t: 'Taka, to the paisa', c: C.usdt, at: 3 },
] as const;

export function OneMarketArt() {
  const { ref, phase } = useStory([2600, 2200, 2200, 3200]);
  return (
    <Stage svgRef={ref} w={480} h={330} label="Instead of a thin layer across many countries, FastKesh builds deep in one: bKash, Nagad and Rocket gateways, agent wallets, the SMS forwarder rail, local bank payouts and taka priced to the paisa — all in Bangladesh.">
      {/* thin, everywhere */}
      <Txt x={16} y={28} s={9} w={800} c={C.faint} letterSpacing="0.06em">THIN, EVERYWHERE</Txt>
      {Array.from({ length: 18 }).map((_, i) => {
        const x = 30 + (i % 6) * 34;
        const y = 64 + Math.floor(i / 6) * 62;
        return (
          <motion.g key={i} initial={false} animate={{ opacity: phase === 0 ? 1 : 0.4 }}>
            <circle cx={x} cy={y} r={9} fill={C.card} stroke={C.line} strokeWidth={1.5} />
            <circle cx={x} cy={y} r={3} fill={C.faint} />
            <rect x={x - 12} y={y + 16} width={24} height={5} rx={2.5} fill={C.blueMid} />
          </motion.g>
        );
      })}
      <Txt x={16} y={250} s={8.5} w={600} c={C.muted}>18 corridors · one layer each</Txt>

      <line x1={236} y1={18} x2={236} y2={262} stroke={C.line} />

      {/* deep, one place */}
      <Txt x={252} y={28} s={9} w={800} c={C.blue} letterSpacing="0.06em">DEEP, ONE PLACE</Txt>
      <path
        d="M272 40 C 300 42, 318 56, 316 78 C 315 92, 306 98, 313 116 C 318 130, 309 146, 286 148 C 266 150, 252 140, 256 118 C 258 104, 268 98, 265 82 C 262 66, 256 44, 272 40 Z"
        fill={C.blueSoft}
        stroke={C.blue}
        strokeWidth={1.8}
      />
      <Txt x={286} y={168} s={9.5} w={800} a="middle">Bangladesh</Txt>
      {LAYERS.map((l, i) => {
        const on = phase >= l.at;
        const y = 220 - i * 38;
        return (
          <motion.g key={l.t} initial={false} animate={{ opacity: on ? 1 : 0.12, x: on ? 0 : 12 }} transition={{ duration: 0.45, delay: on ? (i % 2) * 0.2 : 0 }}>
            <rect x={334} y={y} width={132} height={30} rx={8} fill={C.card} stroke={C.line} />
            <rect x={334} y={y} width={6} height={30} rx={3} fill={l.c} />
            <Txt x={348} y={y + 19} s={8.5} w={700}>{l.t}</Txt>
          </motion.g>
        );
      })}
      <path d="M318 120 C 326 120, 326 236, 334 236" fill="none" stroke={C.blueMid} strokeWidth={1.5} />
      <Show on={phase === 3}>
        <Chip x={252} y={240} w={74} h={22} tone="ok" s={9}>5 layers</Chip>
      </Show>

      <Caption x={16} y={288} w={448} steps={MARKET_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── USD in, taka to the customer ─────────────────────────────────────────
   You price in USD · the customer pays in BDT · you settle in USDT or BDT. */
const LOOP_STEPS = [
  'You price in USD',
  'FastKesh quotes it in taka — base + spread',
  'The customer pays in BDT',
  'You’re credited in USD, and settle in USDT or BDT',
] as const;

export function CurrencyLoopArt() {
  const { ref, phase } = useStory([2000, 2200, 2200, 3200]);
  const stations = [
    { x: 16, t: 'You price in', v: '$25.00', c: C.blue },
    { x: 178, t: 'Quoted at', v: '114.24', c: C.amber },
    { x: 340, t: 'Customer pays', v: '৳2,856.47', c: C.taka },
  ];
  return (
    <Stage svgRef={ref} w={480} h={250} maxW={620} label="You price in USD ($25.00); FastKesh quotes it in taka at the base rate plus a spread (114.24); the customer pays ৳2,856.47 in BDT; you are credited $24.95 in USD and settle in USDT or BDT.">
      {stations.map((s, i) => (
        <motion.g key={s.t} initial={false} animate={{ opacity: phase >= i ? 1 : 0.35 }}>
          <Card x={s.x} y={20} w={124} h={64} r={14} lift={phase === i} />
          <Txt x={s.x + 14} y={42} s={9} w={600} c={C.muted}>{s.t}</Txt>
          <Txt x={s.x + 14} y={68} s={16} w={800} c={s.c}>{s.v}</Txt>
        </motion.g>
      ))}
      <Wire d="M140 52 H178" on={phase >= 1} color={C.blue} arrow="blue" />
      <Wire d="M302 52 H340" on={phase >= 2} color={C.taka} arrow="green" />

      {/* back to you, in USD — then out as USDT or BDT */}
      <Wire d="M402 84 C 402 120, 360 128, 300 128" on={phase >= 3} color={C.ok} arrow="green" />
      <motion.g initial={false} animate={{ opacity: phase >= 3 ? 1 : 0.35 }}>
        <Card x={178} y={106} w={120} h={52} r={14} lift={phase === 3} />
        <Txt x={192} y={126} s={9} w={600} c={C.muted}>Credited</Txt>
        <Txt x={192} y={148} s={15} w={800} c={C.ok}>$24.95</Txt>
        <Wire d="M178 132 H140" on={phase >= 3} color={C.faint} arrow="slate" />
        <Card x={16} y={106} w={124} h={52} r={14} />
        <Coin x={36} y={132} r={10} kind="usdt" />
        <Coin x={60} y={132} r={10} kind="taka" />
        <Txt x={76} y={128} s={9} w={800}>Settle</Txt>
        <Txt x={76} y={142} s={8.5} w={600} c={C.muted}>USDT or BDT</Txt>
      </motion.g>
      {phase === 0 && <Mover path={[[78, 84], [78, 92]]} dur={0.5}><circle r={3} fill={C.blue} /></Mover>}
      {phase === 3 && <Mover path={[[402, 84], [360, 126], [300, 128]]} dur={1}><Coin r={7} kind="usd" /></Mover>}

      <Caption x={16} y={206} w={448} steps={LOOP_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Where your balance goes ──────────────────────────────────────────────
   USDT on TRON: "To an address you control — self-custody. Small amounts
   auto-approve; a payout.completed webhook fires on confirmation."
   Bank: "To a local account, in taka, from the dashboard. An agent delivers
   the funds and the withdrawal is marked complete." */
const PATH_STEPS = [
  'Your USD balance',
  'USDT: to an address you control, auto-approved',
  'Bank: an agent delivers the taka',
  'Both done — webhook, and marked complete',
] as const;

export function SettlePathsArt() {
  const { ref, phase } = useStory([1800, 2800, 2800, 3000]);
  return (
    <Stage svgRef={ref} w={480} h={320} label="Your balance settles either as USDT on TRON to an address you control — small amounts auto-approve and a payout.completed webhook fires — or to a Bangladeshi bank account in taka, delivered by an agent and then marked complete.">
      <Card x={14} y={120} w={120} h={60} r={14} lift={phase === 0} />
      <Txt x={28} y={142} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">BALANCE</Txt>
      <Txt x={28} y={166} s={15} w={800}>$12,504</Txt>

      {/* USDT, self-custody */}
      <Wire d="M134 138 C 160 138, 160 64, 186 64" on={phase === 1 || phase === 3} color={C.usdt} arrow="teal" />
      <Card x={190} y={22} w={276} h={92} r={14} lift={phase === 1} />
      <Coin x={212} y={46} r={11} kind="usdt" />
      <Txt x={230} y={44} s={10.5} w={800}>USDT on TRON</Txt>
      <Txt x={230} y={58} s={8.5} w={600} c={C.muted}>TRC-20 · self-custody</Txt>
      <rect x={204} y={70} width={160} height={26} rx={8} fill={C.panel} stroke={C.line} />
      <Lock x={218} y={83} color={C.usdt} />
      <Txt x={230} y={87} s={8.5} w={600} mono>TR7N…j6t · your keys</Txt>
      <Show on={phase === 1 || phase === 3}>
        <Chip x={372} y={34} w={86} h={18} tone="teal" s={7.5}>auto-approved</Chip>
        <Chip x={372} y={74} w={86} h={18} tone="ok" s={7.5} mono>payout.completed</Chip>
      </Show>
      {phase === 1 && <Mover path={[[134, 138], [160, 100], [186, 64]]} dur={1.1}><Coin r={7} kind="usdt" /></Mover>}

      {/* bank, agent-delivered */}
      <Wire d="M134 162 C 160 162, 160 216, 186 216" on={phase >= 2} color={C.taka} arrow="green" />
      <Card x={190} y={170} w={276} h={92} r={14} lift={phase === 2} />
      <Txt x={206} y={192} s={10.5} w={800}>Bangladeshi bank</Txt>
      <Txt x={206} y={206} s={8.5} w={600} c={C.muted}>in taka, from the dashboard</Txt>
      <circle cx={232} cy={236} r={12} fill={C.takaSoft} />
      <Person x={232} y={238} color={C.taka} s={0.8} />
      <Txt x={250} y={240} s={8.5} w={600} c={C.text}>agent delivers</Txt>
      <path d="M318 236 H352" stroke={C.line} strokeWidth={2} strokeDasharray="3 4" />
      <rect x={358} y={224} width={22} height={22} rx={3} fill={C.blueSoft} stroke={C.blue} />
      <path d="M358 230 h22 M365 224 v22 M373 224 v22" stroke={C.blue} strokeWidth={1.3} />
      <Txt x={388} y={240} s={8} w={600} c={C.muted} mono>••4821</Txt>
      {phase === 2 && <Mover path={[[252, 236], [300, 236], [360, 236]]} dur={1.4} delay={0.3}><Coin r={7} kind="taka" /></Mover>}
      <Show on={phase === 3}>
        <Chip x={380} y={182} w={76} h={18} tone="ok" s={7.5}>complete ✓</Chip>
      </Show>

      <Caption x={14} y={278} w={452} steps={PATH_STEPS} phase={phase} />
    </Stage>
  );
}

/* fallback glyph for the agent-SMS rail card */
export const SmsGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <rect x="6" y="8" width="24" height="16" rx="5" fill={C.blueSoft} />
    <path d="M12 24l-4 6 9-3z" fill={C.blueSoft} />
    <circle cx="13" cy="16" r="1.6" fill={C.blue} />
    <circle cx="18" cy="16" r="1.6" fill={C.blue} />
    <circle cx="23" cy="16" r="1.6" fill={C.blue} />
  </svg>
);
