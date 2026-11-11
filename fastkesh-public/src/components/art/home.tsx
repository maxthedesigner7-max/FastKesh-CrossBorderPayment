import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import {
  Border, Caption, Card, Chip, Coin, Count, Illustrative, Lock, Mover, Person, Phone, Pulse, Show, Stage, Strike, Tick, Txt, Wire,
} from './kit';

/*
 * Home-page illustrations. Each one acts out the paragraph beside it, one
 * clause per phase, with that clause in the caption strip. Figures follow the
 * site's worked example ($25.00 → ৳2,856.47, 2% spread, $24.95 credited) and
 * are labelled illustrative.
 */

const WALLET_DOT = { bKash: '#e2136e', Nagad: '#f7941d', Rocket: '#8c3494' } as const;
const WALLETS = ['bKash', 'Nagad', 'Rocket'] as const;

/* ── Hero ─────────────────────────────────────────────────────────────────
   "Your customers pay the way they already do — bKash, Nagad or Rocket. You
   price in USD and your balance is credited in seconds, then withdrawn as
   USDT or to a local bank." */
const HERO_STEPS = [
  'You price in USD',
  'They pay with bKash, Nagad or Rocket',
  'Your balance is credited in seconds',
  'Withdraw as USDT or to a local bank',
] as const;

export function HeroArt() {
  const { ref, phase } = useStory([2400, 2600, 2400, 3200]);
  const paid = phase >= 2;
  return (
    <Stage svgRef={ref} w={500} h={346} maxW={520} label="You price an order in USD; the customer pays the exact taka amount with bKash, Nagad or Rocket; your USD balance is credited in seconds; then you withdraw as USDT or to a local bank.">
      <Border x={178} y1={14} y2={282} left="Bangladesh" right="Your business" />

      {/* the customer's phone */}
      <Phone x={18} y={28} w={140} h={252}>
        <rect x={10} y={20} width={120} height={26} rx={9} fill={C.blue} />
        <Txt x={70} y={37} s={9} w={700} c="#fff" a="middle">FastKesh checkout</Txt>
        <Txt x={12} y={64} s={8.5} w={600} c={C.muted}>Order #10432 · pay exactly</Txt>
        <Txt x={12} y={87} s={19} w={800}>
          ৳2,856.<tspan fill={C.taka}>47</tspan>
        </Txt>
        <Txt x={12} y={102} s={8.5} w={500} c={C.faint}>≈ $25.00 · held 30:00</Txt>
        {WALLETS.map((wlt, i) => {
          const chosen = paid && i === 0;
          return (
            <g key={wlt}>
              <motion.rect
                x={12}
                y={114 + i * 30}
                width={116}
                height={24}
                rx={8}
                initial={false}
                animate={{ fill: chosen ? C.blueSoft : C.panel, stroke: chosen ? C.blue : C.line }}
              />
              <circle cx={26} cy={126 + i * 30} r={5} fill={WALLET_DOT[wlt]} />
              <Txt x={38} y={129.5 + i * 30} s={9.5} w={700}>{wlt}</Txt>
            </g>
          );
        })}
        {phase === 1 && (
          <motion.rect
            x={12}
            width={116}
            height={24}
            rx={8}
            fill="none"
            stroke={C.blue}
            strokeWidth={2}
            initial={{ y: 114 }}
            animate={{ y: [114, 144, 174, 114] }}
            transition={{ duration: 2.1, times: [0, 0.33, 0.66, 1], ease: 'easeInOut' }}
          />
        )}
        <motion.rect x={12} y={212} width={116} height={26} rx={9} initial={false} animate={{ fill: paid ? C.ok : C.blue }} />
        <Txt x={70} y={229} s={9.5} w={800} c="#fff" a="middle">{paid ? 'Paid ✓' : 'Pay ৳2,856.47'}</Txt>
      </Phone>

      {/* you price in USD */}
      <motion.g initial={false} animate={{ opacity: phase === 0 || phase === 1 ? 1 : 0.55 }}>
        <Card x={196} y={26} w={124} h={64} lift={phase === 0} />
        <Txt x={210} y={46} s={9} w={600} c={C.muted}>You price in USD</Txt>
        <Txt x={210} y={74} s={21} w={800}>$25.00</Txt>
      </motion.g>
      <Show on={phase === 0}>
        <Txt x={336} y={48} s={9} w={600} c={C.muted}>quoted at 114.24</Txt>
        <Txt x={336} y={66} s={12} w={800} c={C.taka}>৳2,856.47</Txt>
        <Txt x={336} y={81} s={8} w={500} c={C.faint}>to the paisa</Txt>
      </Show>
      {phase === 0 && (
        <Mover path={[[196, 58], [176, 66], [150, 80]]} dur={1.4} delay={0.5}>
          <rect x={-26} y={-9} width={52} height={18} rx={9} fill={C.blue} />
          <Txt x={0} y={3.5} s={8.5} w={800} c="#fff" a="middle">৳ quote</Txt>
        </Mover>
      )}

      {/* your USD balance */}
      <Card x={196} y={104} w={290} h={96} lift={phase === 2} />
      <Txt x={212} y={126} s={9} w={700} c={C.faint} letterSpacing="0.06em">YOUR USD BALANCE</Txt>
      <Illustrative x={408} y={114} />
      <Count x={212} y={162} value={paid ? 12504.95 : 12480} instant={phase === 0} s={24} w={800} />
      <Show on={paid}>
        <Txt x={212} y={186} s={10} w={700} c={C.ok}>+$24.95 · order #10432</Txt>
        <Chip x={374} y={170} w={100} h={22} tone="ok" s={9}>in 2.4 seconds</Chip>
      </Show>
      {phase === 2 && (
        <Mover path={[[156, 226], [178, 200], [210, 160]]} dur={1}>
          <circle r={5} fill={C.blue} />
        </Mover>
      )}

      {/* withdraw: USDT or a local bank */}
      <Txt x={198} y={222} s={9} w={700} c={C.faint} letterSpacing="0.06em">WITHDRAW</Txt>
      <motion.g initial={false} animate={{ opacity: phase === 3 ? 1 : 0.5 }}>
        <Card x={196} y={230} w={140} h={52} lift={phase === 3} />
        <Coin x={218} y={256} r={11} kind="usdt" />
        <Txt x={236} y={252} s={10} w={800}>USDT</Txt>
        <Txt x={236} y={266} s={8.5} w={500} c={C.muted}>on TRON</Txt>
        <Card x={346} y={230} w={140} h={52} lift={phase === 3} />
        <rect x={358} y={246} width={20} height={18} rx={3} fill={C.blueSoft} stroke={C.blue} />
        <path d="M358 251 h20 M364 246 v18 M372 246 v18" stroke={C.blue} strokeWidth={1.3} />
        <Txt x={386} y={252} s={10} w={800}>Local bank</Txt>
        <Txt x={386} y={266} s={8.5} w={500} c={C.muted}>in taka</Txt>
      </motion.g>
      {phase === 3 && (
        <>
          <Mover path={[[300, 196], [280, 214], [262, 240]]} dur={1.1}>
            <Coin r={8} kind="usd" />
          </Mover>
          <Mover path={[[330, 196], [360, 214], [384, 240]]} dur={1.1} delay={0.35}>
            <Coin r={8} kind="usd" />
          </Mover>
        </>
      )}

      <Caption x={18} y={302} w={468} steps={HERO_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── The model ────────────────────────────────────────────────────────────
   "FastKesh pre-positions liquidity on both sides through a network of local
   agents… The agent's USD float goes down, your USD balance goes up, and the
   agent keeps the taka the customer paid. One ledger transaction. No border
   crossing in real time." */
const SWAP_STEPS = [
  'Liquidity is pre-positioned on both sides',
  'The customer pays the agent in taka',
  'Float down, your balance up — one transaction',
  'No border crossing — the agent keeps the taka',
] as const;

export function SwapArt() {
  const { ref, phase } = useStory([2200, 2200, 2600, 3000]);
  const swapped = phase >= 2;
  return (
    <Stage svgRef={ref} w={480} h={340} label="Money sits on both sides in advance. The customer pays an agent in taka in Bangladesh; in one ledger transaction the agent's USD float goes down and your USD balance goes up. Nothing crosses the border in real time.">
      <Border x={200} y1={16} y2={270} left="Bangladesh" right="FastKesh ledger · USD" on />

      {/* customer */}
      <Phone x={22} y={32} w={70} h={108}>
        <Txt x={35} y={42} s={7.5} w={600} c={C.muted} a="middle">pay agent</Txt>
        <Txt x={35} y={62} s={10.5} w={800} a="middle">৳2,856.47</Txt>
        <motion.rect x={10} y={76} width={50} height={18} rx={6} initial={false} animate={{ fill: phase >= 1 ? C.ok : C.blue }} />
        <Txt x={35} y={88.5} s={8} w={800} c="#fff" a="middle">{phase >= 1 ? 'Sent' : 'Send'}</Txt>
      </Phone>
      <Txt x={104} y={64} s={9} w={700} c={C.muted}>Customer</Txt>
      <Txt x={104} y={78} s={8.5} w={500} c={C.faint}>pays in taka</Txt>

      {/* agent, in Bangladesh: holds taka */}
      <Card x={16} y={160} w={168} h={100} lift={phase === 1 || phase === 3} />
      <circle cx={38} cy={184} r={12} fill={C.takaSoft} />
      <Person x={38} y={186} color={C.taka} s={0.85} />
      <Txt x={56} y={182} s={10} w={800}>Local agent</Txt>
      <Txt x={56} y={195} s={8.5} w={500} c={C.muted}>taka wallet</Txt>
      <Count x={28} y={228} value={phase >= 1 ? 44056.47 : 41200} instant={phase === 0} symbol="৳" s={17} w={800} />
      <Pulse x={38} y={184} r={12} on={phase === 0} color={C.taka} />
      <Show on={phase === 3}>
        <Chip x={28} y={238} w={120} h={16} tone="green" s={8}>keeps ৳2,856.47</Chip>
      </Show>
      {phase === 1 && (
        <Mover path={[[60, 142], [70, 160], [96, 214]]} dur={1.3}>
          <Coin r={10} kind="taka" />
        </Mover>
      )}

      {/* the ledger, in USD */}
      <Card x={216} y={34} w={250} h={226} lift={swapped && phase === 2} />
      <motion.rect
        x={216}
        y={34}
        width={250}
        height={30}
        rx={14}
        initial={false}
        animate={{ fill: swapped ? C.blue : C.blueSoft }}
      />
      <motion.rect x={216} y={50} width={250} height={14} initial={false} animate={{ fill: swapped ? C.blue : C.blueSoft }} />
      <Txt x={232} y={54} s={9} w={800} c={swapped ? '#fff' : C.blue} letterSpacing="0.05em">
        {swapped ? 'ONE LEDGER TRANSACTION' : 'PRE-FUNDED, IN USD'}
      </Txt>

      <Txt x={232} y={94} s={9.5} w={700} c={C.muted}>Agent USD float</Txt>
      <Count x={452} y={94} value={swapped ? 8215 : 8240} instant={phase === 0} s={12} w={800} a="end" />
      <rect x={232} y={102} width={220} height={12} rx={6} fill={C.blueSoft} />
      <motion.rect x={232} y={102} height={12} rx={6} fill={C.blue} initial={false} animate={{ width: swapped ? 150 : 176 }} transition={{ duration: phase === 0 ? 0 : 1 }} />
      <Pulse x={242} y={108} r={6} on={phase === 0} />
      <Show on={swapped}>
        <Txt x={452} y={132} s={10} w={800} c={C.red} a="end">−$25.00 goes down</Txt>
      </Show>

      <Txt x={232} y={164} s={9.5} w={700} c={C.muted}>Your USD balance</Txt>
      <Count x={452} y={164} value={swapped ? 12504.95 : 12480} instant={phase === 0} s={12} w={800} a="end" />
      <rect x={232} y={172} width={220} height={12} rx={6} fill={C.okSoft} />
      <motion.rect x={232} y={172} height={12} rx={6} fill={C.ok} initial={false} animate={{ width: swapped ? 204 : 182 }} transition={{ duration: phase === 0 ? 0 : 1 }} />
      <Show on={swapped}>
        <Txt x={452} y={202} s={10} w={800} c={C.ok} a="end">+$24.95 goes up</Txt>
      </Show>
      <Show on={swapped}>
        <path d="M222 92 C 214 92, 214 168, 222 168" fill="none" stroke={C.blue} strokeWidth={2} />
        <Txt x={232} y={240} s={9} w={600} c={C.muted}>settles the moment it confirms</Txt>
      </Show>

      {/* nothing crossed the border: drawn last, over both sides */}
      <Show on={phase === 3}>
        <circle cx={200} cy={130} r={15} fill={C.card} stroke={C.red} strokeWidth={1.5} />
        <path d="M193 123 L207 137" stroke={C.red} strokeWidth={2} strokeLinecap="round" />
        <rect x={168} y={150} width={64} height={18} rx={9} fill={C.card} stroke="#fecaca" />
        <Txt x={200} y={162.5} s={8.5} w={800} c={C.red} a="middle">0 crossed</Txt>
      </Show>

      <Caption x={16} y={296} w={448} steps={SWAP_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Confirmation ─────────────────────────────────────────────────────────
   "FastKesh reconciles evidence from three rails against every open payment."
   Official gateway (default) · agent SMS forwarder · customer confirmation,
   which never confirms on its own. */
const RAILS_STEPS = [
  'Every open payment has a unique paisa marker',
  '“I’ve paid” only asks the matcher to look',
  'An agent SMS for Tk 2,856.47 matches exactly one',
  'A gateway callback confirms ৳6,213.10',
] as const;

const OPEN_ROWS = [
  { id: '10433', amt: ['৳1,142.', '58'] },
  { id: '10432', amt: ['৳2,856.', '47'] },
  { id: '10431', amt: ['৳6,213.', '10'] },
] as const;

export function RailsArt() {
  const { ref, phase } = useStory([2400, 2600, 2800, 3000]);
  const status = (row: number): { t: string; tone: 'slate' | 'amber' | 'ok' } => {
    if (row === 1) return phase >= 2 ? { t: 'paid', tone: 'ok' } : phase === 1 ? { t: 'pending', tone: 'amber' } : { t: 'open', tone: 'slate' };
    if (row === 2) return phase >= 3 ? { t: 'paid', tone: 'ok' } : { t: 'open', tone: 'slate' };
    return { t: 'open', tone: 'slate' };
  };
  const sources = [
    { y: 26, t: 'Official gateway', s: 'provider callback', hot: phase === 3, tone: C.blue },
    { y: 100, t: 'Agent SMS', s: '“You received Tk…”', hot: phase === 2, tone: C.taka },
    { y: 174, t: 'Customer', s: '“I’ve paid”', hot: phase === 1, tone: C.amber },
  ];
  return (
    <Stage svgRef={ref} w={480} h={340} label="Evidence from three rails — the official gateway, the agent SMS forwarder and the customer's own confirmation — is reconciled against every open payment. Each open payment has a unique paisa marker, so an amount matches exactly one; the customer's word alone only marks it pending.">
      {sources.map((src) => (
        <motion.g key={src.t} initial={false} animate={{ opacity: src.hot || phase === 0 ? 1 : 0.6 }}>
          <Card x={12} y={src.y} w={150} h={58} lift={src.hot} />
          <circle cx={32} cy={src.y + 29} r={7} fill={src.tone} />
          <Txt x={46} y={src.y + 26} s={10} w={800}>{src.t}</Txt>
          <Txt x={46} y={src.y + 42} s={8.5} w={500} c={C.muted}>{src.s}</Txt>
        </motion.g>
      ))}
      <Wire d="M162 55 C 190 55, 196 120, 214 124" on color={C.line} />
      <Wire d="M162 129 H 214" on color={C.line} />
      <Wire d="M162 203 C 190 203, 196 140, 214 134" on={phase !== 1} color={C.line} />
      <Show on={phase === 1}>
        <path d="M162 203 C 190 203, 196 140, 214 134" fill="none" stroke={C.amber} strokeWidth={2} strokeDasharray="4 4" />
      </Show>

      {/* the matcher */}
      <circle cx={240} cy={129} r={27} fill={phase >= 2 ? C.blue : C.card} stroke={C.blue} strokeWidth={2} />
      <Txt x={240} y={132} s={8} w={800} c={phase >= 2 ? '#fff' : C.blue} a="middle">reconcile</Txt>
      <Pulse x={240} y={129} r={27} on={phase >= 1} color={phase === 1 ? C.amber : C.blue} />
      {phase === 1 && (
        <Mover path={[[162, 203], [196, 160], [214, 134]]} dur={1.2}>
          <rect x={-22} y={-8} width={44} height={16} rx={8} fill={C.amberSoft} stroke={C.amber} />
          <Txt x={0} y={3} s={7.5} w={800} c={C.amber} a="middle">look now</Txt>
        </Mover>
      )}
      {phase === 2 && (
        <Mover path={[[162, 129], [190, 129], [214, 129]]} dur={1}>
          <Coin r={9} kind="taka" />
        </Mover>
      )}
      {phase === 3 && (
        <Mover path={[[162, 55], [196, 90], [214, 124]]} dur={1}>
          <circle r={6} fill={C.blue} />
        </Mover>
      )}

      {/* open payments */}
      <Txt x={290} y={30} s={8.5} w={800} c={C.faint} letterSpacing="0.06em">OPEN PAYMENTS</Txt>
      {OPEN_ROWS.map((r, i) => {
        const st = status(i);
        const y = 42 + i * 58;
        const lit = (i === 1 && phase === 2) || (i === 2 && phase === 3);
        return (
          <g key={r.id}>
            <Card x={286} y={y} w={182} h={46} r={11} lift={lit} stroke={st.tone === 'ok' ? '#86d19f' : C.line} />
            <Txt x={300} y={y + 19} s={8.5} w={600} c={C.muted}>order-{r.id}</Txt>
            <Txt x={300} y={y + 36} s={12} w={800} mono>
              {r.amt[0]}
              <tspan fill={C.taka}>{r.amt[1]}</tspan>
            </Txt>
            <Chip x={404} y={y + 12} w={54} h={20} tone={st.tone} s={8.5}>{st.t}</Chip>
          </g>
        );
      })}
      <Wire d="M267 129 C 276 129, 276 123, 286 123" on={phase === 2} color={C.ok} />
      <Wire d="M267 136 C 276 150, 276 181, 286 181" on={phase === 3} color={C.ok} />
      <Show on={phase >= 1}>
        <Txt x={290} y={232} s={8.5} w={600} c={C.muted}>{phase === 1 ? 'pending — still needs evidence' : 'matched on the exact amount'}</Txt>
      </Show>

      <Caption x={12} y={300} w={456} steps={RAILS_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Settlement ───────────────────────────────────────────────────────────
   USDT on TRON: Request → Approve → Broadcast → Confirmed (small amounts
   auto-approve; payout.completed webhook). Bangladeshi bank, in taka:
   Request → Approve → Agent pays → Complete. */
const SETTLE_STEPS = [
  'Request — the amount is reserved from your balance',
  'Approve — small USDT amounts auto-approve',
  'Broadcast on TRON · an agent pays the bank',
  'Confirmed — payout.completed webhook',
] as const;

function Lane({ y, title, sub, steps, phase, kind }: {
  y: number;
  title: string;
  sub: string;
  steps: readonly string[];
  phase: number;
  kind: 'usdt' | 'bank';
}) {
  const xs = [196, 262, 328, 394];
  return (
    <g>
      <Card x={176} y={y} w={292} h={110} r={14} />
      {kind === 'usdt' ? (
        <Coin x={198} y={y + 24} r={11} kind="usdt" />
      ) : (
        <g>
          <rect x={188} y={y + 15} width={20} height={18} rx={3} fill={C.blueSoft} stroke={C.blue} />
          <path d={`M188 ${y + 20} h20 M194 ${y + 15} v18 M202 ${y + 15} v18`} stroke={C.blue} strokeWidth={1.3} />
        </g>
      )}
      <Txt x={218} y={y + 22} s={10.5} w={800}>{title}</Txt>
      <Txt x={218} y={y + 35} s={8.5} w={500} c={C.muted}>{sub}</Txt>
      <path d={`M${xs[0]} ${y + 66} H${xs[3]}`} stroke={C.line} strokeWidth={2} />
      <motion.path
        d={`M${xs[0]} ${y + 66} H${xs[3]}`}
        stroke={kind === 'usdt' ? C.usdt : C.blue}
        strokeWidth={2.5}
        initial={false}
        animate={{ pathLength: phase / 3 }}
        transition={{ duration: 0.7 }}
      />
      {steps.map((s, i) => (
        <g key={s}>
          {i === 3 ? (
            <Tick x={xs[i]} y={y + 66} r={9} on={phase >= 3} />
          ) : (
            <motion.circle
              cx={xs[i]}
              cy={y + 66}
              r={7}
              initial={false}
              animate={{ fill: phase >= i ? (kind === 'usdt' ? C.usdt : C.blue) : C.card, stroke: phase >= i ? (kind === 'usdt' ? C.usdt : C.blue) : C.line }}
              strokeWidth={2}
            />
          )}
          <Txt x={xs[i]} y={y + 90} s={8.5} w={phase === i ? 800 : 600} c={phase >= i ? C.ink : C.faint} a="middle">{s}</Txt>
        </g>
      ))}
    </g>
  );
}

export function SettlementArt() {
  const { ref, phase } = useStory([2200, 2200, 2600, 3000]);
  return (
    <Stage svgRef={ref} w={480} h={330} label="Withdrawing your USD balance: as USDT on TRON (request, approve — small amounts auto-approve — broadcast, confirmed with a payout.completed webhook) or to a Bangladeshi bank in taka (request, approve, an agent pays, complete).">
      <Card x={12} y={92} w={150} h={96} lift={phase === 0} />
      <Txt x={26} y={114} s={8.5} w={800} c={C.faint} letterSpacing="0.06em">YOUR BALANCE</Txt>
      {/* the request reserves the amount: counts down each time the story restarts */}
      <Count key={phase === 0 ? 'request' : 'after'} x={26} y={144} from={phase === 0 ? 12504.95 : undefined} value={12154.95} s={18} w={800} />
      <Txt x={26} y={164} s={9} w={700} c={C.amber}>−$350.00 reserved</Txt>
      <Txt x={26} y={178} s={8.5} w={500} c={C.faint}>$150 USDT · $200 bank</Txt>
      <Wire d="M162 120 C 170 120, 168 66, 176 66" on color={C.line} />
      <Wire d="M162 160 C 170 160, 168 202, 176 202" on color={C.line} />

      <Lane y={12} title="USDT on TRON" sub="to an address you control" steps={['Request', 'Approve', 'Broadcast', 'Confirmed']} phase={phase} kind="usdt" />
      <Lane y={146} title="Bangladeshi bank" sub="in taka, from the dashboard" steps={['Request', 'Approve', 'Agent pays', 'Complete']} phase={phase} kind="bank" />

      <Show on={phase === 1}>
        <Chip x={300} y={22} w={92} h={18} tone="teal" s={8}>auto-approved</Chip>
      </Show>
      <Show on={phase === 2}>
        <Txt x={404} y={30} s={8} w={700} c={C.usdt} mono>tx 9f3a…c21</Txt>
        <Chip x={300} y={156} w={92} h={18} tone="green" s={8}>agent delivers ৳</Chip>
      </Show>
      <Show on={phase >= 3}>
        <Chip x={316} y={22} w={142} h={18} tone="ok" s={8} mono>payout.completed</Chip>
      </Show>
      {phase === 2 && (
        <>
          <Mover path={[[262, 78], [300, 70], [328, 78]]} dur={1.4}>
            <Coin r={7} kind="usdt" />
          </Mover>
          <Mover path={[[262, 212], [300, 204], [328, 212]]} dur={1.4} delay={0.3}>
            <Coin r={7} kind="taka" />
          </Mover>
        </>
      )}

      <Caption x={12} y={292} w={456} steps={SETTLE_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Pricing teaser ───────────────────────────────────────────────────────
   "FastKesh's margin is a small spread built into the FX rate. Most of it is
   rebated to you at settlement. No per-transaction card fee, no monthly fee,
   no setup fee." */
const PRICE_STEPS = [
  'The margin is a small spread in the FX rate',
  'On a $25.00 payment, that spread is $0.50',
  'Most of it — $0.45 — is rebated to you',
  'No card fee. No monthly fee. No setup fee.',
] as const;

export function SpreadTeaserArt() {
  const { ref, phase } = useStory([2400, 2200, 2600, 3000]);
  return (
    <Stage svgRef={ref} w={460} h={330} maxW={460} label="FastKesh's only charge is a small spread in the FX rate: on a $25.00 payment the spread is $0.50, $0.45 of it is rebated to you, so you are credited $24.95. There is no card fee, monthly fee or setup fee.">
      {/* the rate */}
      <Card x={12} y={12} w={436} h={70} />
      <Txt x={28} y={36} s={8.5} w={800} c={C.faint} letterSpacing="0.06em">USD → BDT</Txt>
      <Txt x={28} y={64} s={18} w={800}>112.00</Txt>
      <Txt x={96} y={64} s={10} w={600} c={C.muted}>base</Txt>
      <rect x={140} y={44} width={86} height={26} rx={13} fill={C.amberSoft} stroke="#fcd9a8" />
      <Txt x={183} y={61} s={10} w={800} c={C.amber} a="middle">+ 2% spread</Txt>
      <Pulse x={183} y={57} r={14} on={phase === 0} color={C.amber} />
      <Txt x={240} y={64} s={14} w={700} c={C.faint}>=</Txt>
      <Txt x={260} y={64} s={18} w={800} c={C.blue}>114.24</Txt>
      <Txt x={330} y={64} s={10} w={600} c={C.muted}>rate charged</Txt>

      {/* the $25 payment and its spread */}
      <Txt x={14} y={110} s={9} w={700} c={C.muted}>A $25.00 payment</Txt>
      <rect x={14} y={118} width={378} height={30} rx={8} fill={C.blue} />
      <Txt x={26} y={137} s={10} w={800} c="#fff">$24.50 · your payout</Txt>
      <motion.rect x={396} y={118} width={52} height={30} rx={8} initial={false} animate={{ fill: phase >= 1 ? C.amber : '#fcd9a8' }} />
      <Txt x={422} y={137} s={9.5} w={800} c="#fff" a="middle">$0.50</Txt>
      <Show on={phase >= 1}>
        <Txt x={448} y={164} s={8.5} w={700} c={C.amber} a="end">the spread</Txt>
      </Show>

      {/* where the spread goes */}
      <Show on={phase >= 2}>
        <Txt x={14} y={190} s={9} w={700} c={C.muted}>Where the $0.50 goes</Txt>
        <rect x={14} y={198} width={300} height={24} rx={7} fill={C.takaBright} />
        <Txt x={24} y={214} s={9.5} w={800} c="#14532d">$0.45 rebated to you · 90%</Txt>
        <rect x={318} y={198} width={14} height={24} rx={4} fill={C.blue} />
        <rect x={336} y={198} width={28} height={24} rx={4} fill={C.faint} />
        <Txt x={372} y={214} s={8.5} w={600} c={C.muted}>agent · FastKesh</Txt>
      </Show>
      {phase === 2 && (
        <Mover path={[[422, 150], [300, 176], [160, 208]]} dur={1.3}>
          <Coin r={9} kind="usd" />
        </Mover>
      )}

      {/* nothing else */}
      {['card fee', 'monthly fee', 'setup fee'].map((f, i) => (
        <g key={f}>
          <rect x={14 + i * 100} y={238} width={90} height={24} rx={12} fill={C.card} stroke={C.line} />
          <Txt x={59 + i * 100} y={254} s={9.5} w={700} c={phase >= 3 ? C.faint : C.muted} a="middle">{f}</Txt>
          <Strike x1={22 + i * 100} x2={96 + i * 100} y={250} on={phase >= 3} />
        </g>
      ))}
      <Txt x={448} y={248} s={8.5} w={700} c={C.muted} a="end">credited</Txt>
      <Count x={448} y={268} value={phase >= 2 ? 24.95 : 24.5} instant={phase === 0} s={18} w={900} a="end" />

      <Caption x={14} y={288} w={434} steps={PRICE_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Integrity ────────────────────────────────────────────────────────────
   "Every balance is the running total of an append-only, double-entry ledger
   — no editable balance fields. The agent debit and your credit post in one
   database transaction, or not at all." */
const LEDGER_STEPS = [
  'Append-only: entries are added, never edited',
  'The agent debit and your credit commit together',
  '…or not at all: a failed transaction posts neither',
  'Each balance is the running total — nothing to edit',
] as const;

const OLD_ROWS = [
  ['Float top-up', 'agent', '+$500.00', '$8,240.00'],
  ['Payment 10431', 'merchant', '+$54.30', '$12,480.00'],
] as const;

export function LedgerArt() {
  const { ref, phase } = useStory([2400, 2600, 3000, 3200]);
  const cols = [30, 156, 270, 446];
  const row = (y: number, r: readonly string[], color: string, dim = false) => (
    <g opacity={dim ? 0.55 : 1}>
      <Txt x={cols[0]} y={y} s={10} w={600}>{r[0]}</Txt>
      <Txt x={cols[1]} y={y} s={9.5} w={500} c={C.muted}>{r[1]}</Txt>
      <Txt x={cols[2]} y={y} s={10} w={800} c={color}>{r[2]}</Txt>
      <Txt x={cols[3]} y={y} s={10} w={700} a="end">{r[3]}</Txt>
    </g>
  );
  return (
    <Stage svgRef={ref} w={480} h={360} label="An append-only, double-entry ledger: entries are only ever added; the agent debit and your credit commit together in one database transaction, or a failed transaction posts neither; every balance is the running total of its entries.">
      <Card x={12} y={12} w={456} h={290} />
      <Txt x={30} y={40} s={9} w={800} c={C.faint} letterSpacing="0.06em">ENTRY</Txt>
      <Txt x={cols[1]} y={40} s={9} w={800} c={C.faint} letterSpacing="0.06em">ACCOUNT</Txt>
      <Txt x={cols[2]} y={40} s={9} w={800} c={C.faint} letterSpacing="0.06em">AMOUNT</Txt>
      <motion.text
        x={cols[3]}
        y={40}
        fontSize={9}
        fontWeight={800}
        textAnchor="end"
        letterSpacing="0.06em"
        initial={false}
        animate={{ fill: phase === 3 ? C.blue : C.faint }}
      >
        RUNNING BALANCE
      </motion.text>
      <line x1={28} y1={50} x2={452} y2={50} stroke={C.line} />

      {OLD_ROWS.map((r, i) => (
        <g key={r[0]}>
          {row(74 + i * 32, r, C.ok)}
          <Lock x={21} y={70 + i * 32} s={0.9} color={phase === 0 ? C.blue : C.line} />
        </g>
      ))}
      <Show on={phase === 0}>
        <rect x={26} y={128} width={428} height={30} rx={8} fill="none" stroke={C.blue} strokeDasharray="4 4" />
        <Txt x={240} y={147} s={9} w={700} c={C.blue} a="middle">next entry appends here</Txt>
      </Show>

      {/* committed together */}
      <Show on={phase >= 1} dy={-8}>
        <rect x={22} y={128} width={436} height={66} rx={10} fill={C.blueSoft} stroke={C.blueMid} />
        {row(150, ['Payment 10432', 'agent', '−$25.00', '$8,215.00'], C.red)}
        {row(178, ['Payment 10432', 'merchant', '+$24.95', '$12,504.95'], C.ok)}
        <Chip x={370} y={120} w={84} h={16} tone="blue" s={7.5}>COMMITTED</Chip>
      </Show>

      {/* or not at all */}
      <Show on={phase === 2} dy={-8}>
        <rect x={22} y={204} width={436} height={66} rx={10} fill={C.redSoft} stroke="#fecaca" strokeDasharray="4 4" />
        {row(226, ['Payment 10433', 'agent', '−$40.00', '—'], C.red, true)}
        {row(254, ['Payment 10433', 'merchant', '+$39.92', '—'], C.ok, true)}
        <Chip x={360} y={196} w={94} h={16} tone="red" s={7.5}>ROLLED BACK</Chip>
      </Show>
      {phase === 2 && (
        <motion.path
          d="M30 218 L450 262"
          stroke={C.red}
          strokeWidth={2}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, delay: 1.1 }}
        />
      )}

      {/* the running total */}
      <Show on={phase === 3}>
        <rect x={360} y={56} width={100} height={140} rx={8} fill="none" stroke={C.blue} strokeWidth={1.5} />
        <rect x={30} y={212} width={270} height={26} rx={13} fill={C.card} stroke={C.line} />
        <Txt x={44} y={229} s={9.5} w={700} c={C.faint} mono>UPDATE balance = …</Txt>
        <Strike x1={38} x2={292} y={225} on={phase === 3} />
        <Txt x={30} y={262} s={10} w={700} c={C.blue}>balance = Σ entries = $12,504.95</Txt>
        <Tick x={440} y={258} r={9} on={phase === 3} />
      </Show>

      <Caption x={12} y={318} w={456} steps={LEDGER_STEPS} phase={phase} dark />
    </Stage>
  );
}
