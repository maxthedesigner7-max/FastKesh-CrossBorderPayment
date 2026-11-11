import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import { Caption, Card, Chip, Coin, Count, Cross, Mover, Person, Show, Stage, Strike, Tick, Txt, Wire } from './kit';

/* About page illustrations. */

/* ── Hero ─────────────────────────────────────────────────────────────────
   "FastKesh exists for one job: let a business abroad collect from customers
   in Bangladesh and hold the result in USD, without a local entity, card
   rails, or a treasury operation." */
const FOCUS_STEPS = [
  'One job: collect from customers in Bangladesh',
  '…and hold the result in USD',
  'No local entity · no card rails · no treasury operation',
] as const;

export function FocusArt() {
  const { ref, phase } = useStory([2800, 2600, 3400]);
  return (
    <Stage svgRef={ref} w={480} h={320} label="A business abroad collects from customers in Bangladesh and holds the result in USD, without a local entity, card rails or a treasury operation.">
      <path d="M200 16 V214" stroke={C.faint} strokeWidth={1.5} strokeDasharray="3 5" />
      <Txt x={192} y={20} s={9} w={700} c={C.taka} a="end">Bangladesh</Txt>
      <Txt x={208} y={20} s={9} w={700} c={C.blue}>Abroad</Txt>

      {/* customers */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Card x={20} y={36 + i * 60} w={150} h={48} r={12} />
          <circle cx={44} cy={60 + i * 60} r={13} fill={C.takaSoft} />
          <Person x={44} y={62 + i * 60} color={C.taka} s={0.85} />
          <Txt x={64} y={56 + i * 60} s={9} w={700}>Customer</Txt>
          <Txt x={64} y={71 + i * 60} s={9} w={800} c={C.taka}>{['৳2,856.47', '৳1,142.58', '৳6,213.10'][i]}</Txt>
        </g>
      ))}
      {phase === 0 && [0, 1, 2].map((i) => (
        <Mover key={i} path={[[170, 60 + i * 60], [200, 110], [236, 116]]} dur={1.2} delay={i * 0.35}>
          <Coin r={8} kind="taka" />
        </Mover>
      ))}

      {/* the business abroad, holding USD */}
      <Card x={240} y={50} w={224} h={128} r={16} lift={phase === 1} />
      <rect x={256} y={66} width={26} height={22} rx={4} fill={C.blueSoft} />
      <path d="M256 74 h26 M262 66 l-3 8 M276 66 l3 8" stroke={C.blue} strokeWidth={1.4} fill="none" />
      <Txt x={292} y={76} s={10} w={800}>Your business</Txt>
      <Txt x={292} y={90} s={8.5} w={600} c={C.muted}>anywhere abroad</Txt>
      <Txt x={256} y={118} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">HELD IN USD</Txt>
      <Count x={256} y={150} value={phase >= 1 ? 12569.2 : 12480} instant={phase === 0} s={22} w={800} />
      <Show on={phase >= 1}>
        <Txt x={448} y={150} s={9} w={800} c={C.ok} a="end">+$89.20</Txt>
      </Show>

      {/* without */}
      {['local entity', 'card rails', 'treasury operation'].map((t, i) => (
        <g key={t}>
          <rect x={20 + i * 152} y={226} width={140} height={30} rx={15} fill={C.card} stroke={C.line} />
          <Txt x={90 + i * 152} y={245} s={10} w={700} c={phase === 2 ? C.faint : C.muted} a="middle">{t}</Txt>
          <Strike x1={32 + i * 152} x2={148 + i * 152} y={241} on={phase === 2} />
        </g>
      ))}

      <Caption x={16} y={278} w={448} steps={FOCUS_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── The idea ─────────────────────────────────────────────────────────────
   "FastKesh works with a network of local agents who keep pre-funded USD
   balances. When a customer pays in taka, an agent absorbs it against their
   float, and a double-entry ledger moves the USD to the merchant in one
   transaction. Settlement between FastKesh and its agents happens
   separately, in batches, off the critical path — so the merchant sees a
   balance in seconds." */
const IDEA_STEPS = [
  'Local agents keep pre-funded USD balances',
  'A customer pays in taka; the agent absorbs it',
  'The ledger moves the USD to the merchant — seconds',
  'Agents settle with FastKesh later, in batches',
] as const;

export function PrepositionArt() {
  const { ref, phase } = useStory([2400, 2400, 2600, 3400]);
  return (
    <Stage svgRef={ref} w={480} h={340} label="Agents keep pre-funded USD balances. A customer pays an agent in taka, the agent absorbs it against their float, and the ledger moves USD to the merchant in one transaction, within seconds. Settlement between FastKesh and the agents happens separately, in batches, off the critical path.">
      <Txt x={16} y={26} s={9} w={800} c={C.blue} letterSpacing="0.06em">THE CRITICAL PATH · SECONDS</Txt>
      <rect x={10} y={34} width={460} height={140} rx={16} fill={C.blueSoft} stroke={C.blueMid} />

      <Card x={22} y={62} w={110} h={84} r={12} />
      <Person x={46} y={92} color={C.muted} s={0.9} />
      <Txt x={62} y={90} s={9} w={700}>Customer</Txt>
      <Txt x={34} y={130} s={10} w={800} c={C.taka}>৳2,856.47</Txt>

      <Card x={164} y={52} w={140} h={104} r={12} lift={phase === 0 || phase === 1} />
      <circle cx={186} cy={76} r={12} fill={C.takaSoft} />
      <Person x={186} y={78} color={C.taka} s={0.8} />
      <Txt x={204} y={74} s={9} w={700}>Local agent</Txt>
      <Txt x={204} y={87} s={8} w={600} c={C.muted}>USD float</Txt>
      <rect x={176} y={102} width={116} height={10} rx={5} fill={C.card} />
      <motion.rect x={176} y={102} height={10} rx={5} fill={C.blue} initial={false}
        animate={{ width: phase >= 2 ? 92 : 104 }} transition={{ duration: phase === 0 ? 0 : 0.8 }} />
      <Count x={176} y={134} value={phase >= 2 ? 8215 : 8240} instant={phase === 0} s={12} w={800} />
      <Show on={phase >= 1}><Txt x={292} y={134} s={8} w={700} c={C.taka} a="end">+৳ kept</Txt></Show>
      {phase === 1 && <Mover path={[[132, 112], [148, 110], [170, 108]]} dur={0.9}><Coin r={8} kind="taka" /></Mover>}

      <Card x={336} y={62} w={122} h={84} r={12} lift={phase === 2} />
      <Txt x={348} y={82} s={9} w={700}>Merchant</Txt>
      <Txt x={348} y={95} s={8} w={600} c={C.muted}>USD balance</Txt>
      <Count x={348} y={126} value={phase >= 2 ? 12504.95 : 12480} instant={phase === 0} s={12.5} w={800} />
      <Wire d="M304 104 H336" on={phase >= 2} color={C.blue} arrow="blue" />
      <Show on={phase >= 2}>
        <Chip x={312} y={152} w={146} h={18} tone="ok" s={8}>one ledger txn · in seconds</Chip>
      </Show>

      {/* off the critical path */}
      <Txt x={16} y={202} s={9} w={800} c={C.faint} letterSpacing="0.06em">OFF THE CRITICAL PATH · IN BATCHES</Txt>
      <rect x={10} y={210} width={460} height={70} rx={16} fill={C.card} stroke={C.line} strokeDasharray="5 5" />
      <Txt x={30} y={250} s={9.5} w={700}>FastKesh</Txt>
      <Txt x={450} y={250} s={9.5} w={700} a="end">Agents</Txt>
      <path d="M96 246 H384" stroke={C.line} strokeWidth={2} />
      <motion.g initial={false} animate={{ x: phase === 3 ? 230 : 0, opacity: phase === 3 ? 1 : 0.35 }}
        transition={{ duration: phase === 3 ? 2.6 : 0, ease: 'easeInOut' }}>
        <rect x={100} y={232} width={64} height={28} rx={7} fill={C.panel} stroke={C.faint} />
        {[0, 1, 2].map((k) => <rect key={k} x={108 + k * 18} y={240} width={12} height={12} rx={2} fill={C.faint} />)}
      </motion.g>
      <Txt x={240} y={272} s={8.5} w={600} c={C.muted} a="middle">daily batch — the merchant never waits on it</Txt>

      <Caption x={16} y={296} w={448} steps={IDEA_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Compliance ───────────────────────────────────────────────────────────
   "FastKesh reviews every merchant before an account goes live. We don't
   onboard gambling, betting, adult content, unlicensed forex, crypto
   exchanges, or unlicensed lending." */
const APPS = [
  { t: 'SaaS subscriptions', ok: true },
  { t: 'Online casino', ok: false },
  { t: 'Digital marketplace', ok: true },
  { t: 'Crypto exchange', ok: false },
] as const;

const SCREEN_STEPS = [
  'Every merchant is reviewed before going live',
  'Gambling and betting: declined',
  'Allowed categories go live',
  'Crypto exchanges, unlicensed forex and lending: declined',
] as const;

export function ComplianceArt() {
  const { ref, phase } = useStory([2400, 2400, 2400, 3200]);
  const app = APPS[phase];
  const live = APPS.filter((a, i) => a.ok && i <= phase);
  const declined = APPS.filter((a, i) => !a.ok && i <= phase);
  return (
    <Stage svgRef={ref} w={480} h={330} label="Every merchant application is reviewed before an account goes live; allowed businesses such as SaaS and marketplaces go live, while gambling, betting, adult content, unlicensed forex, crypto exchanges and unlicensed lending are declined.">
      {/* the application under review */}
      <motion.g key={phase} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45 }}>
        <Card x={16} y={96} w={150} h={76} r={12} lift />
        <Txt x={30} y={118} s={8.5} w={700} c={C.faint} letterSpacing="0.05em">APPLICATION</Txt>
        <Txt x={30} y={140} s={10.5} w={800}>{app.t}</Txt>
        <Txt x={30} y={158} s={8.5} w={600} c={C.muted}>KYB documents ✓</Txt>
      </motion.g>

      {/* the review */}
      <Wire d="M166 134 H200" on color={C.blue} arrow="blue" />
      <rect x={204} y={96} width={72} height={76} rx={14} fill={C.blue} />
      <circle cx={236} cy={126} r={11} fill="none" stroke="#fff" strokeWidth={2.2} />
      <path d="M244 134 L252 142" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
      <Txt x={240} y={162} s={9} w={800} c="#fff" a="middle">review</Txt>
      {app.ok ? <Tick x={274} y={98} r={10} on /> : <Cross x={274} y={98} r={10} on />}

      {/* outcomes */}
      <Wire d="M276 118 C 300 118, 300 72, 324 72" on={app.ok} color={C.ok} arrow="green" />
      <Wire d="M276 150 C 300 150, 300 214, 324 214" on={!app.ok} color={C.red} arrow="red" />
      <Card x={328} y={22} w={138} h={112} r={14} stroke="#bbe5c8" />
      <Txt x={342} y={44} s={9} w={800} c={C.ok} letterSpacing="0.05em">ACCOUNT LIVE</Txt>
      {live.map((a, i) => (
        <motion.g key={a.t} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Tick x={350} y={68 + i * 26} r={7} />
          <Txt x={362} y={72 + i * 26} s={9} w={600}>{a.t}</Txt>
        </motion.g>
      ))}
      <Card x={328} y={150} w={138} h={112} r={14} stroke="#fecaca" />
      <Txt x={342} y={172} s={9} w={800} c={C.red} letterSpacing="0.05em">DECLINED</Txt>
      {declined.map((a, i) => (
        <motion.g key={a.t} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Cross x={350} y={196 + i * 26} r={7} />
          <Txt x={362} y={200 + i * 26} s={9} w={600} c={C.muted}>{a.t}</Txt>
        </motion.g>
      ))}
      <Txt x={16} y={210} s={8.5} w={700} c={C.faint}>NOT ONBOARDED</Txt>
      <Txt x={16} y={226} s={8.5} w={600} c={C.muted}>gambling · betting · adult content</Txt>
      <Txt x={16} y={240} s={8.5} w={600} c={C.muted}>unlicensed forex · crypto exchanges</Txt>
      <Txt x={16} y={254} s={8.5} w={600} c={C.muted}>unlicensed lending</Txt>

      <Caption x={16} y={284} w={448} steps={SCREEN_STEPS} phase={phase} />
    </Stage>
  );
}
