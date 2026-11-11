import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import { Caption, Card, Chip, Coin, Count, Mover, Show, Stage, Tick, Txt, Wire } from './kit';

/*
 * How-it-works page illustrations.
 */

/* ── Hero ─────────────────────────────────────────────────────────────────
   "Money is pre-positioned on both sides. Only a ledger entry moves." —
   "A cross-border payout is slow because real money has to travel between
   countries before anyone is paid. FastKesh removes that wait with … local
   agents who hold pre-funded USD balances." */
const PRE_STEPS = [
  'Both sides are already funded',
  'The usual way: real money travels between countries',
  'FastKesh: only a ledger entry moves',
  'Paid in seconds — the usual way is still on day 4',
] as const;

export function PrepositionedArt() {
  const { ref, phase } = useStory([2400, 2600, 2600, 3200]);
  const bagX = [128, 186, 262, 330][phase];
  return (
    <Stage svgRef={ref} w={480} h={340} label="The usual way, real money travels between countries for days before the merchant is paid. With FastKesh, money already sits on both sides — taka with local agents in Bangladesh, USD pre-funded with FastKesh — and only a ledger entry moves, so the merchant is paid in seconds.">
      <path d="M240 18 V270" stroke={C.faint} strokeWidth={1.5} strokeDasharray="3 5" />
      <Txt x={232} y={20} s={9} w={700} c={C.taka} a="end">Bangladesh</Txt>
      <Txt x={248} y={20} s={9} w={700} c={C.blue}>Abroad</Txt>

      {/* the usual way */}
      <Txt x={16} y={44} s={9} w={800} c={C.faint} letterSpacing="0.06em">THE USUAL WAY</Txt>
      <Card x={16} y={54} w={92} h={58} r={12} />
      <Txt x={28} y={76} s={9} w={700}>Customer</Txt>
      <Txt x={28} y={92} s={8.5} w={500} c={C.muted}>pays</Txt>
      <Card x={372} y={54} w={92} h={58} r={12} />
      <Txt x={384} y={76} s={9} w={700}>Merchant</Txt>
      <Txt x={384} y={93} s={8.5} w={700} c={C.amber}>waiting…</Txt>
      <path d="M108 83 H372" stroke={C.line} strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" />
      {[['bank', 166, 30], ['correspondent', 240, 70], ['bank', 314, 30]].map(([l, x, w]) => (
        <g key={`${l}-${x}`}>
          <circle cx={x as number} cy={83} r={5} fill={C.card} stroke={C.faint} strokeWidth={1.5} />
          <rect x={(x as number) - (w as number) / 2} y={119} width={w as number} height={13} rx={4} fill={C.card} />
          <Txt x={x as number} y={128.5} s={8} w={600} c={C.faint} a="middle">{l}</Txt>
        </g>
      ))}
      <motion.g initial={false} animate={{ x: bagX }} transition={{ duration: phase === 0 ? 0 : 2.2, ease: 'linear' }}>
        <path d="M-9 76 q9 -12 18 0 l3 13 h-24 z" fill="#c9a96e" stroke="#9a7b45" />
        <Txt x={0} y={88} s={8} w={900} c="#5b4520" a="middle">$</Txt>
        <rect x={-18} y={52} width={36} height={14} rx={7} fill={C.amberSoft} stroke="#fcd9a8" />
        <Txt x={0} y={62} s={7.5} w={800} c={C.amber} a="middle">day {phase + 1}</Txt>
      </motion.g>

      {/* FastKesh */}
      <Txt x={16} y={168} s={9} w={800} c={C.blue} letterSpacing="0.06em">FASTKESH</Txt>
      <Card x={16} y={178} w={140} h={84} r={12} lift={phase === 0} />
      <Txt x={28} y={198} s={9} w={700}>Local agents</Txt>
      <Txt x={28} y={211} s={8.5} w={500} c={C.muted}>hold taka</Txt>
      {[0, 1, 2, 3].map((i) => <Coin key={i} x={36 + i * 20} y={240} r={9} kind="taka" />)}
      <Card x={324} y={178} w={140} h={84} r={12} lift={phase === 0} />
      <Txt x={336} y={198} s={9} w={700}>Pre-funded USD</Txt>
      <Txt x={336} y={211} s={8.5} w={500} c={C.muted}>with FastKesh</Txt>
      {[0, 1, 2, 3].map((i) => <Coin key={i} x={344 + i * 20} y={240} r={9} kind="usd" />)}

      <path d="M156 220 H324" stroke={C.blueMid} strokeWidth={1.5} strokeDasharray="4 5" />
      {phase === 2 && (
        <Mover path={[[160, 220], [240, 220], [320, 220]]} dur={0.7} fade={false}>
          <rect x={-26} y={-11} width={52} height={22} rx={6} fill={C.card} stroke={C.blue} strokeWidth={1.5} />
          <path d="M-18 -4 h22 M-18 1 h30 M-18 6 h16" stroke={C.blue} strokeWidth={1.5} strokeLinecap="round" />
        </Mover>
      )}
      <Show on={phase === 2 || phase === 3}>
        <Txt x={240} y={208} s={8.5} w={700} c={C.blue} a="middle">one ledger entry</Txt>
        <Chip x={344} y={150} w={120} h={20} tone="ok" s={8.5}>merchant paid ✓ 2s</Chip>
      </Show>

      <Caption x={16} y={296} w={448} steps={PRE_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Paisa markers ────────────────────────────────────────────────────────
   "Every live payment gets a unique 1–99 paisa marker, so an incoming amount
   matches exactly one open payment. Matching is idempotent — the same
   evidence arriving twice is harmless." */
const MARK_STEPS = [
  'Each open payment ends in its own paisa marker',
  'An incoming Tk 2,856.47 matches exactly one',
  'The same evidence again? Already matched — ignored',
] as const;

const LIVE = [
  ['৳2,856.', '12'],
  ['৳2,856.', '47'],
  ['৳2,856.', '83'],
] as const;

export function MarkerArt() {
  const { ref, phase } = useStory([2400, 2600, 3000]);
  return (
    <Stage svgRef={ref} w={480} h={214} maxW={620} label="Three open payments for the same order value end in different paisa — .12, .47, .83 — so an incoming Tk 2,856.47 matches exactly one; the same evidence arriving again is recognised and ignored.">
      {LIVE.map((m, i) => {
        const hit = i === 1 && phase >= 1;
        return (
          <g key={m[1]}>
            <motion.rect x={260} y={14 + i * 40} width={204} height={32} rx={9} initial={false}
              animate={{ fill: hit ? C.okSoft : C.card, stroke: hit ? '#86d19f' : C.line }} />
            <Txt x={274} y={35 + i * 40} s={12} w={800} mono>
              {m[0]}
              <tspan fill={C.taka}>{m[1]}</tspan>
            </Txt>
            <Txt x={452} y={35 + i * 40} s={8.5} w={700} c={hit ? C.ok : C.faint} a="end">{hit ? 'matched' : 'open'}</Txt>
          </g>
        );
      })}
      <Show on={phase >= 1}>
        <path d="M18 34 h170 a9 9 0 0 1 9 9 v18 a9 9 0 0 1 -9 9 h-160 l-10 8 l1 -8 a9 9 0 0 1 -9 -9 v-18 a9 9 0 0 1 9 -9 z" fill={C.takaSoft} stroke="#cfe9b8" transform="translate(4 0)" />
        <Txt x={26} y={50} s={8.5} w={600} c={C.text}>You received</Txt>
        <Txt x={26} y={66} s={12} w={800}>Tk 2,856.<tspan fill={C.taka}>47</tspan></Txt>
        <Txt x={186} y={50} s={7.5} w={600} c={C.muted} a="end" mono>8N7A6D</Txt>
        <Wire d="M206 54 C 230 54, 236 74, 258 74" on color={C.ok} />
      </Show>
      <Show on={phase === 2}>
        <path d="M18 104 h170 a9 9 0 0 1 9 9 v18 a9 9 0 0 1 -9 9 h-160 l-10 8 l1 -8 a9 9 0 0 1 -9 -9 v-18 a9 9 0 0 1 9 -9 z" fill={C.panel} stroke={C.line} transform="translate(4 0)" />
        <Txt x={26} y={120} s={8.5} w={600} c={C.muted}>Same SMS again</Txt>
        <Txt x={26} y={136} s={12} w={800} c={C.faint}>Tk 2,856.47</Txt>
        <Wire d="M206 124 C 230 124, 236 146, 258 146" on color={C.faint} dash="3 4" />
        <Chip x={260} y={136} w={204} h={22} tone="slate" s={9}>already matched · ignored</Chip>
      </Show>
      <Caption x={16} y={176} w={448} steps={MARK_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Settlement, and what happens when things go wrong ───────────────────
   Settlement states, the failed / rejected branch ("reserve credited back ·
   payout.failed"), and a refunded dispute ("the swap is reversed — your payout
   is clawed back and the agent's float reinstated"). */
const FIX_STEPS = [
  'Requested — $150 is reserved from your balance',
  'Approved — by FastKesh, or automatically if small',
  'Submitted on-chain',
  'Confirmed — payout.completed',
  'If it fails or is rejected, the reserve comes back',
  'A refunded dispute reverses the swap',
] as const;

const NODES = [
  { x: 60, t: 'Requested' },
  { x: 180, t: 'Approved' },
  { x: 300, t: 'Submitted' },
  { x: 420, t: 'Confirmed' },
] as const;

export function SettlementPathsArt() {
  const { ref, phase } = useStory([2200, 2000, 2000, 2600, 3000, 3400]);
  const failRun = phase === 4;
  // The dispute (phase 5) is about a completed payment: keep the completed path drawn.
  const reached = failRun ? 2 : phase === 5 ? 3 : phase;
  const done = phase === 3 || phase === 5;
  const balance = phase <= 3 ? 12354.95 : 12504.95;
  return (
    <Stage svgRef={ref} w={480} h={350} label="A settlement is requested (the amount is reserved), approved, submitted and confirmed with a payout.completed webhook. If it fails or is rejected the reserve is credited back with payout.failed. A refunded dispute reverses the swap: your payout is clawed back and the agent's float reinstated.">
      <path d="M60 60 H420" stroke={C.line} strokeWidth={2.5} />
      <motion.path d="M60 60 H420" stroke={failRun ? C.red : C.blue} strokeWidth={2.5} initial={false}
        animate={{ pathLength: reached / 3 }} transition={{ duration: phase === 0 ? 0 : 0.6 }} />
      {NODES.map((n, i) => (
        <g key={n.t}>
          {i === 3 ? (
            <Tick x={n.x} y={60} r={15} on={done} />
          ) : (
            <motion.circle cx={n.x} cy={60} r={12} strokeWidth={2} initial={false}
              animate={{ fill: reached >= i ? (failRun ? C.redSoft : C.blue) : C.card, stroke: failRun && reached >= i ? C.red : C.blue }} />
          )}
          <Txt x={n.x} y={96} s={9.5} w={700} a="middle" c={reached >= i ? C.ink : C.faint}>{n.t}</Txt>
        </g>
      ))}
      <Show on={phase === 3}>
        <Chip x={344} y={22} w={124} h={20} tone="ok" s={8.5} mono>payout.completed</Chip>
      </Show>

      {/* failed / rejected */}
      <Wire d="M300 74 C 300 120, 260 132, 240 132" on={failRun} color={C.red} dash="4 4" arrow="red" />
      <motion.g initial={false} animate={{ opacity: failRun ? 1 : 0.35 }}>
        <rect x={150} y={118} width={88} height={28} rx={9} fill={C.card} stroke="#fca5a5" />
        <Txt x={194} y={136} s={9} w={800} c={C.red} a="middle">Failed / Rejected</Txt>
      </motion.g>
      <Show on={failRun}>
        <Chip x={20} y={122} w={120} h={20} tone="red" s={8.5} mono>payout.failed</Chip>
        <Txt x={250} y={164} s={9} w={700} c={C.ok}>+$150.00 reserve credited back</Txt>
      </Show>

      {/* your balance */}
      <Card x={20} y={176} w={170} h={50} r={12} />
      <Txt x={32} y={195} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">YOUR BALANCE</Txt>
      <Count x={32} y={216} value={phase >= 5 ? 12480 : balance} instant={phase === 0} s={14} w={800} />
      <Show on={phase <= 3}><Txt x={180} y={216} s={8.5} w={700} c={C.amber} a="end">$150 reserved</Txt></Show>

      {/* a refunded dispute */}
      <Show on={phase === 5}>
        <rect x={16} y={236} width={448} height={50} rx={12} fill={C.redSoft} stroke="#fecaca" />
        <Txt x={30} y={256} s={9} w={800} c={C.red}>Dispute refunded — the swap reverses</Txt>
        <Txt x={30} y={274} s={9} w={600} c={C.text}>your payout clawed back −$24.95</Txt>
        <Txt x={450} y={274} s={9} w={600} c={C.text} a="end">agent float reinstated +$25.00</Txt>
      </Show>
      {phase === 5 && (
        <Mover path={[[190, 210], [300, 230], [420, 262]]} dur={1.4} delay={0.4}>
          <Coin r={8} kind="usd" />
        </Mover>
      )}

      <Caption x={16} y={306} w={448} steps={FIX_STEPS} phase={phase} />
    </Stage>
  );
}
