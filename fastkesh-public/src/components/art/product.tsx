import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import { Caption, Card, Chip, Coin, Count, Lock, Mover, Phone, Pulse, Show, Stage, Strike, Tick, Txt, Wire } from './kit';

/*
 * Product page: the hero, and one illustration per product block, each acting
 * out that block's paragraph.
 */

/* ── Hero ─────────────────────────────────────────────────────────────────
   "No cards, no monthly fee, no local entity required. One integration covers
   collection, confirmation, and settlement." */
const ONE_STEPS = [
  'No cards. No monthly fee. No local entity.',
  'Collection — the customer pays in taka',
  'Confirmation — matched automatically',
  'Settlement — the money out, in USD',
] as const;

export function OneIntegrationArt() {
  const { ref, phase } = useStory([2600, 2200, 2200, 3000]);
  const stages = [
    { x: 156, t: 'Collection', s: 'customer pays ৳' },
    { x: 268, t: 'Confirmation', s: 'matched to you' },
    { x: 380, t: 'Settlement', s: 'USD out' },
  ];
  return (
    <Stage svgRef={ref} w={500} h={340} maxW={520} label="One integration covers collection, confirmation and settlement, with no cards, no monthly fee and no local entity.">
      {/* what you don't need */}
      {['cards', 'monthly fee', 'local entity'].map((t, i) => (
        <g key={t}>
          <rect x={150 + i * 112} y={22} width={100} height={28} rx={14} fill={C.card} stroke={C.line} />
          <Txt x={200 + i * 112} y={40} s={10} w={700} c={phase === 0 ? C.muted : C.faint} a="middle">{t}</Txt>
          <Strike x1={160 + i * 112} x2={240 + i * 112} y={36} on />
        </g>
      ))}
      <Txt x={18} y={41} s={9} w={800} c={C.faint} letterSpacing="0.05em">NOT NEEDED</Txt>

      {/* your one integration */}
      <Card x={16} y={126} w={112} h={92} r={14} lift={phase >= 1} />
      <rect x={28} y={140} width={88} height={10} rx={3} fill={C.blueSoft} />
      <rect x={28} y={156} width={60} height={10} rx={3} fill={C.blueSoft} />
      <Txt x={28} y={186} s={10} w={800}>Your app</Txt>
      <Txt x={28} y={202} s={8.5} w={600} c={C.muted} mono>one API key</Txt>
      <Wire d="M128 172 H146" on color={C.blue} width={3} />

      {/* the one integration covers three stages */}
      <rect x={146} y={96} width={344} height={152} rx={18} fill={C.blueSoft} stroke={C.blueMid} />
      <Txt x={162} y={116} s={9} w={800} c={C.blue} letterSpacing="0.05em">ONE INTEGRATION</Txt>
      {stages.map((s, i) => {
        const on = phase >= i + 1;
        return (
          <g key={s.t}>
            <Card x={s.x} y={126} w={100} h={108} r={12} lift={phase === i + 1} stroke={on ? C.blueMid : C.line} />
            <g transform={`translate(${s.x + 50} 164)`}>
              {i === 0 && <Coin r={14} kind="taka" />}
              {i === 1 && <Tick x={0} y={0} r={14} on={on} color={C.blue} />}
              {i === 2 && (
                <>
                  <Coin x={-10} r={12} kind="usd" />
                  <Coin x={12} r={12} kind="usdt" />
                </>
              )}
            </g>
            <Txt x={s.x + 50} y={204} s={10} w={800} a="middle" c={on ? C.ink : C.faint}>{s.t}</Txt>
            <Txt x={s.x + 50} y={220} s={8.5} w={600} a="middle" c={C.muted}>{s.s}</Txt>
            {i < 2 && <Wire d={`M${s.x + 100} 180 H${s.x + 112}`} on={phase >= i + 2} color={C.blue} width={2.5} />}
          </g>
        );
      })}
      {phase >= 1 && (
        <Mover key={phase} path={[[stages[phase - 1].x + 50, 150], [stages[phase - 1].x + 50, 140]]} dur={0.6}>
          <circle r={4} fill={C.blue} />
        </Mover>
      )}
      <Show on={phase === 3}>
        <Chip x={380} y={258} w={110} h={22} tone="ok" s={9}>money out ✓</Chip>
      </Show>

      <Caption x={16} y={298} w={468} steps={ONE_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Hosted checkout ──────────────────────────────────────────────────────
   "The page shows the exact taka amount to the paisa, the mobile-money
   options, and a countdown, and it confirms itself the moment the payment
   lands — then redirects the customer back to you." */
const CHECKOUT_STEPS = [
  'The exact amount, to the paisa',
  'The mobile-money options',
  'A countdown while it’s held',
  'Confirms itself, sends them back',
] as const;

export function CheckoutArt() {
  const { ref, phase } = useStory([2200, 2400, 2200, 3200]);
  const clock = ['29:58', '29:51', '29:44', '29:40'][phase];
  const callouts = [
    { y: 70, t: 'Exact amount', s: '.47 is this payment’s marker', to: [146, 92] },
    { y: 134, t: 'bKash · Nagad · Rocket', s: 'the app they already use', to: [146, 150] },
    { y: 198, t: 'Countdown', s: 'held for 30 minutes', to: [146, 222] },
    { y: 262, t: 'Confirms itself', s: 'then redirects back to you', to: [146, 262] },
  ];
  return (
    <Stage svgRef={ref} w={480} h={350} label="The hosted checkout shows the exact taka amount to the paisa, the bKash, Nagad and Rocket options, and a countdown; it confirms itself when the payment lands and redirects the customer back to you.">
      <Phone x={20} y={20} w={150} h={282}>
        <rect x={10} y={22} width={130} height={28} rx={9} fill={C.blue} />
        <Txt x={75} y={40} s={9.5} w={700} c="#fff" a="middle">FastKesh checkout</Txt>
        <Txt x={14} y={68} s={8.5} w={600} c={C.muted}>Pay exactly</Txt>
        <motion.rect x={8} y={74} width={134} height={30} rx={8} initial={false} animate={{ fill: phase === 0 ? C.takaSoft : 'rgba(0,0,0,0)' }} />
        <Txt x={14} y={96} s={20} w={800}>৳2,856.<tspan fill={C.taka}>47</tspan></Txt>
        {(['bKash', 'Nagad', 'Rocket'] as const).map((wlt, i) => (
          <g key={wlt}>
            <rect x={14} y={112 + i * 28} width={122} height={22} rx={7} fill={C.panel} stroke={C.line} />
            <circle cx={28} cy={123 + i * 28} r={5} fill={['#e2136e', '#f7941d', '#8c3494'][i]} />
            <Txt x={40} y={126.5 + i * 28} s={9} w={700}>{wlt}</Txt>
          </g>
        ))}
        {phase === 1 && (
          <motion.rect x={14} width={122} height={22} rx={7} fill="none" stroke={C.blue} strokeWidth={2}
            initial={{ y: 112 }} animate={{ y: [112, 140, 168, 112] }} transition={{ duration: 1.9, times: [0, 0.33, 0.66, 1] }} />
        )}
        <rect x={14} y={200} width={122} height={24} rx={8} fill={phase === 2 ? C.amberSoft : C.panel} stroke={phase === 2 ? '#fcd9a8' : C.line} />
        <Txt x={75} y={216} s={10} w={800} c={C.amber} a="middle" mono>{clock}</Txt>
        <motion.rect x={14} y={234} width={122} height={30} rx={9} initial={false} animate={{ fill: phase === 3 ? C.ok : C.blueSoft }} />
        <Txt x={75} y={253} s={9} w={800} c={phase === 3 ? '#fff' : C.blue} a="middle">{phase === 3 ? 'Paid ✓ returning…' : 'Waiting for payment'}</Txt>
      </Phone>

      {callouts.map((c, i) => {
        const on = phase === i || (phase === 3 && i === 3);
        return (
          <motion.g key={c.t} initial={false} animate={{ opacity: on ? 1 : 0.4 }}>
            <path d={`M${c.to[0] + 24} ${c.to[1]} H200 L212 ${c.y}`} fill="none" stroke={on ? C.blue : C.line} strokeWidth={1.5} />
            <circle cx={c.to[0] + 24} cy={c.to[1]} r={3} fill={on ? C.blue : C.line} />
            <Card x={212} y={c.y - 24} w={252} h={48} r={12} lift={on} />
            <Txt x={228} y={c.y - 4} s={10.5} w={800}>{c.t}</Txt>
            <Txt x={228} y={c.y + 12} s={9} w={500} c={C.muted}>{c.s}</Txt>
          </motion.g>
        );
      })}
      <Show on={phase === 3}>
        <Chip x={366} y={250} w={88} h={18} tone="slate" s={7.5} mono>shop.example ↩</Chip>
      </Show>
      <Txt x={20} y={322} s={8.5} w={600} c={C.faint}>No card data · no PCI scope</Txt>
      <Caption x={196} y={312} w={268} steps={CHECKOUT_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── One REST API ─────────────────────────────────────────────────────────
   "Create a payment, read its state, list events, request a settlement.
   Bearer-token auth, JSON in and out, idempotent on your own reference id." */
const API_STEPS = [
  'Bearer token, JSON in',
  'JSON out — the payment, its taka amount, a checkout link',
  'The same reference id again returns the same payment',
  'Read its state · list events · request a settlement',
] as const;

export function ApiArt() {
  const { ref, phase } = useStory([2400, 2600, 2600, 3000]);
  const mono = { mono: true as const };
  return (
    <Stage svgRef={ref} w={480} h={346} label="Create a payment with a bearer token and a JSON body; the JSON response returns the payment, its taka amount and checkout link; repeating the same externalId returns the same payment; the same API reads its state, lists events and requests settlements.">
      <rect x={12} y={12} width={456} height={124} rx={12} fill={C.term} />
      <Txt x={28} y={36} s={10} w={800} c="#a3e635" {...mono}>POST /api/v1/payments</Txt>
      <Txt x={28} y={54} s={9} w={500} c="#94a3b8" {...mono}>Authorization: Bearer sk_live_…</Txt>
      <Txt x={28} y={78} s={9.5} w={500} c="#e2e8f0" {...mono}>{'{ "externalId": "order-10432",'}</Txt>
      <Txt x={40} y={96} s={9.5} w={500} c="#e2e8f0" {...mono}>{'"amount": 25.00, "targetCurrency": "BDT" }'}</Txt>
      <Show on={phase === 2}>
        <Chip x={360} y={22} w={96} h={20} tone="amber" s={8.5}>sent again</Chip>
      </Show>
      {phase <= 2 && (
        <Mover key={phase} path={[[240, 136], [240, 152]]} dur={0.5}>
          <circle r={4} fill={C.blue} />
        </Mover>
      )}

      <Show on={phase === 1 || phase === 2}>
        <rect x={12} y={152} width={456} height={110} rx={12} fill={C.card} stroke={C.line} />
        <Chip x={28} y={164} w={86} h={20} tone="ok" s={9} mono>{phase === 2 ? '200 OK' : '201 Created'}</Chip>
        <Txt x={28} y={204} s={9.5} w={500} c={C.text} {...mono}>{'"paymentId": "pay_7Hx2…",'}</Txt>
        <Txt x={28} y={222} s={9.5} w={500} c={C.text} {...mono}>{'"localAmount": 2856.47, "state": "ASSIGNED",'}</Txt>
        <Txt x={28} y={240} s={9.5} w={500} c={C.text} {...mono}>{'"paymentPageUrl": "https://pay.fastkesh.com/…"'}</Txt>
        <Show on={phase === 2}>
          <rect x={22} y={190} width={196} height={20} rx={6} fill="none" stroke={C.ok} strokeWidth={1.5} />
          <Txt x={452} y={180} s={9.5} w={800} c={C.ok} a="end">same payment — idempotent</Txt>
        </Show>
      </Show>

      <Show on={phase === 3}>
        <rect x={12} y={152} width={456} height={110} rx={12} fill={C.card} stroke={C.line} />
        {[
          ['GET', '/payments/{id}', 'read its state'],
          ['GET', '/payments/events', 'list events'],
          ['POST', '/settlements', 'request a settlement'],
        ].map(([m, p, d], i) => (
          <g key={p}>
            <Chip x={28 + i * 146} y={168} w={42} h={20} tone={m === 'GET' ? 'ok' : 'blue'} s={8.5} mono>{m}</Chip>
            <Txt x={76 + i * 146} y={182} s={8.5} w={600} {...mono}>{p}</Txt>
            <Txt x={28 + i * 146} y={208} s={8.5} w={500} c={C.muted}>{d}</Txt>
          </g>
        ))}
        <Chip x={28} y={226} w={140} h={22} tone="amber" s={8.5}>sandbox from day one</Chip>
      </Show>

      <Caption x={12} y={302} w={456} steps={API_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Confirmation engine ──────────────────────────────────────────────────
   "Every open payment gets a unique paisa marker, so an incoming payment
   matches exactly one payment on the amount alone. Evidence from the official
   rail, the agent SMS forwarder, and customer confirmation all reconcile in
   one place." Idempotent · a real pending state · a 30-minute window. */
const ENGINE_STEPS = [
  'A 30-minute window opens for the payment',
  '“I’ve paid” makes it pending — not a hard fail',
  'An SMS for the exact amount matches it',
  'The same evidence again is safe to replay',
] as const;

export function EngineArt() {
  const { ref, phase } = useStory([2200, 2400, 2600, 3000]);
  const status = phase === 0 ? { t: 'open', tone: 'slate' as const } : phase === 1 ? { t: 'pending', tone: 'amber' as const } : { t: 'matched', tone: 'ok' as const };
  const left = [1, 0.96, 0.9, 0.88][phase];
  const inputs = [
    { y: 34, t: 'Official rail', c: C.blue, hot: false },
    { y: 96, t: 'Agent SMS', c: C.taka, hot: phase === 2 || phase === 3 },
    { y: 158, t: 'Customer', c: C.amber, hot: phase === 1 },
  ];
  return (
    <Stage svgRef={ref} w={480} h={340} label="Evidence from the official rail, the agent SMS forwarder and the customer's confirmation reconciles in one place. The customer's word only makes a payment pending; an SMS for the exact amount matches it; replaying the same evidence changes nothing; the payment has a 30-minute window.">
      {inputs.map((s) => (
        <motion.g key={s.t} initial={false} animate={{ opacity: s.hot ? 1 : 0.55 }}>
          <Card x={14} y={s.y} w={118} h={44} r={11} lift={s.hot} />
          <circle cx={32} cy={s.y + 22} r={6} fill={s.c} />
          <Txt x={44} y={s.y + 26} s={9.5} w={800}>{s.t}</Txt>
          <Wire d={`M132 ${s.y + 22} C 150 ${s.y + 22}, 150 118, 168 118`} on color={s.hot ? s.c : C.line} dash={s.t === 'Customer' ? '4 4' : undefined} />
        </motion.g>
      ))}
      <circle cx={196} cy={118} r={28} fill={C.blue} />
      <Txt x={196} y={115} s={8} w={800} c="#fff" a="middle">one</Txt>
      <Txt x={196} y={126} s={8} w={800} c="#fff" a="middle">place</Txt>
      <Pulse x={196} y={118} r={28} on={phase >= 1} />
      {phase === 2 && <Mover path={[[132, 118], [150, 118], [168, 118]]} dur={0.7}><Coin r={7} kind="taka" /></Mover>}
      {phase === 3 && <Mover path={[[132, 118], [150, 118], [168, 118]]} dur={0.7}><Coin r={7} kind="taka" /></Mover>}

      {/* the payment */}
      <Wire d="M224 118 H246" on color={C.blue} />
      <Card x={250} y={70} w={216} h={124} r={14} />
      <Txt x={266} y={94} s={9} w={600} c={C.muted}>order-10432</Txt>
      <Txt x={266} y={120} s={17} w={800} mono>৳2,856.<tspan fill={C.taka}>47</tspan></Txt>
      <Chip x={380} y={82} w={74} h={22} tone={status.tone} s={9}>{status.t}</Chip>
      <Txt x={266} y={150} s={8.5} w={700} c={C.muted}>window</Txt>
      <rect x={266} y={158} width={184} height={10} rx={5} fill={C.amberSoft} />
      <motion.rect x={266} y={158} height={10} rx={5} fill={C.amber} initial={false} animate={{ width: 184 * left }} transition={{ duration: phase === 0 ? 0 : 0.8 }} />
      <Txt x={450} y={150} s={8.5} w={800} c={C.amber} a="end" mono>{['30:00', '28:48', '27:10', '26:31'][phase]}</Txt>

      <Show on={phase === 1}>
        <Txt x={250} y={216} s={9.5} w={700} c={C.amber}>pending, waiting for a real sighting</Txt>
      </Show>
      <Show on={phase === 2}>
        <Txt x={250} y={216} s={9.5} w={700} c={C.ok}>exactly one payment ends in .47</Txt>
      </Show>
      <Show on={phase === 3}>
        <Txt x={250} y={216} s={9.5} w={700} c={C.muted}>same SMS again → already matched</Txt>
        <Chip x={250} y={226} w={120} h={20} tone="slate" s={8.5}>no second credit</Chip>
      </Show>

      <Caption x={14} y={296} w={452} steps={ENGINE_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── USD balance & settlement ─────────────────────────────────────────────
   "Your collected balance is held in USD. Withdraw it as USDT on TRON
   (TRC-20) to an address you control, or to a Bangladeshi bank account in
   taka. Available and reserved balances are always derived from the ledger." */
const BAL_STEPS = [
  'Available and reserved are derived from the ledger',
  'A $150 settlement is reserved',
  'Under the threshold, it auto-approves → USDT to your address',
  'Or withdraw to a Bangladeshi bank, in taka',
] as const;

export function BalanceArt() {
  const { ref, phase } = useStory([2600, 2200, 2800, 3000]);
  const reserved = phase === 1 || phase === 2 ? 150 : phase === 3 ? 200 : 0;
  const available = [12504.95, 12354.95, 12354.95, 12154.95][phase];
  return (
    <Stage svgRef={ref} w={480} h={340} label="Your balance is held in USD; available and reserved amounts are derived from the ledger. A settlement reserves the amount, auto-approves under a threshold and goes out as USDT on TRON to your own address, or to a Bangladeshi bank account in taka, with payout webhooks.">
      {/* ledger */}
      <Txt x={16} y={30} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">LEDGER</Txt>
      {[['+$24.95', C.ok], ['+$54.30', C.ok], ['+$11.20', C.ok], [phase >= 1 ? '−$150.00' : '…', phase >= 1 ? C.red : C.faint]].map(([v, c], i) => (
        <g key={i}>
          <rect x={14} y={40 + i * 26} width={112} height={20} rx={6} fill={C.panel} />
          <Txt x={118} y={54 + i * 26} s={9.5} w={800} c={c} a="end">{v}</Txt>
        </g>
      ))}
      <Txt x={70} y={160} s={22} w={900} c={C.blue} a="middle">Σ</Txt>
      <Wire d="M126 96 H150" on color={C.blue} arrow="blue" />

      {/* derived balances */}
      <Card x={154} y={34} w={150} h={124} r={14} />
      <Txt x={168} y={56} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">AVAILABLE</Txt>
      <Count x={168} y={80} value={available} instant={phase === 0} s={16} w={800} />
      <Txt x={168} y={110} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">RESERVED</Txt>
      <Count x={168} y={134} value={reserved} instant={phase === 0} s={16} w={800} c={reserved ? C.amber : C.faint} />

      {/* settle */}
      <Wire d="M304 74 C 330 74, 330 56, 352 56" on={phase === 2} color={C.usdt} arrow="teal" />
      <Wire d="M304 120 C 330 120, 330 138, 352 138" on={phase === 3} color={C.taka} arrow="green" />
      <motion.g initial={false} animate={{ opacity: phase === 2 ? 1 : 0.45 }}>
        <Card x={356} y={30} w={110} h={58} r={12} lift={phase === 2} />
        <Coin x={376} y={52} r={10} kind="usdt" />
        <Txt x={392} y={50} s={9.5} w={800}>USDT</Txt>
        <Txt x={392} y={63} s={8} w={500} c={C.muted}>TRC-20</Txt>
        <Txt x={368} y={80} s={7.5} w={600} c={C.muted} mono>TR7N…j6t (yours)</Txt>
      </motion.g>
      <motion.g initial={false} animate={{ opacity: phase === 3 ? 1 : 0.45 }}>
        <Card x={356} y={110} w={110} h={58} r={12} lift={phase === 3} />
        <Coin x={376} y={132} r={10} kind="taka" />
        <Txt x={392} y={130} s={9.5} w={800}>BD bank</Txt>
        <Txt x={392} y={143} s={8} w={500} c={C.muted}>in taka</Txt>
        <Txt x={368} y={160} s={7.5} w={600} c={C.muted} mono>DBBL ••4821</Txt>
      </motion.g>
      {phase === 2 && <Mover path={[[304, 74], [330, 62], [356, 56]]} dur={1}><Coin r={7} kind="usdt" /></Mover>}
      {phase === 3 && <Mover path={[[304, 120], [330, 132], [356, 138]]} dur={1}><Coin r={7} kind="taka" /></Mover>}

      <Show on={phase === 2}>
        <Chip x={154} y={180} w={150} h={22} tone="teal" s={9}>auto-approved · under $200</Chip>
      </Show>
      <Show on={phase >= 2}>
        <Chip x={316} y={180} w={150} h={22} tone="ok" s={8.5} mono>payout.completed</Chip>
      </Show>
      <Txt x={16} y={238} s={9} w={600} c={C.muted}>No balance column — every figure above is a sum of ledger entries.</Txt>

      <Caption x={14} y={296} w={452} steps={BAL_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Signed webhooks + events feed ────────────────────────────────────────
   "FastKesh POSTs an HMAC-signed JSON body on every payment and settlement
   state change, with retry and backoff. A polling events feed lets you
   reconcile anything a webhook missed without contacting support." */
const HOOK_STEPS = [
  'A state change is POSTed, HMAC-signed',
  'You verify the signature, answer 2xx',
  'A delivery fails — it retries with backoff',
  'Missed one? The events feed has it',
] as const;

export function WebhookSignArt() {
  const { ref, phase } = useStory([2200, 2200, 2800, 3200]);
  return (
    <Stage svgRef={ref} w={480} h={340} label="Every state change is POSTed as an HMAC-signed JSON body; you verify the signature and answer 2xx; failed deliveries retry with backoff; the events feed returns anything a webhook missed.">
      <rect x={14} y={18} width={210} height={158} rx={12} fill={C.term} />
      <Txt x={28} y={40} s={9.5} w={800} c="#a3e635" mono>POST your webhook URL</Txt>
      <Txt x={28} y={60} s={8.5} w={600} c="#fbbf24" mono>X-FastKesh-Signature:</Txt>
      <Txt x={28} y={74} s={8.5} w={500} c="#cbd5e1" mono>t=1731322800,v1=9f3a…</Txt>
      <Txt x={28} y={98} s={8.5} w={500} c="#e2e8f0" mono>{'{ "event": "payment.succeeded",'}</Txt>
      <Txt x={38} y={114} s={8.5} w={500} c="#e2e8f0" mono>{'"externalId": "order-10432",'}</Txt>
      <Txt x={38} y={130} s={8.5} w={500} c="#e2e8f0" mono>{'"status": "COMPLETED" }'}</Txt>
      <Show on={phase === 0}><rect x={22} y={48} width={194} height={32} rx={6} fill="none" stroke="#fbbf24" strokeWidth={1.5} /></Show>

      <Wire d="M224 96 H262" on color={phase === 2 ? C.red : C.blue} dash={phase === 2 ? '4 4' : undefined} arrow={phase === 2 ? 'red' : 'blue'} />
      {(phase === 0 || phase === 2) && <Mover key={phase} path={[[224, 96], [264, 96]]} dur={0.7}><circle r={4} fill={phase === 2 ? C.red : C.blue} /></Mover>}

      <Card x={266} y={30} w={200} h={130} r={14} />
      <Txt x={282} y={52} s={10} w={800}>Your server</Txt>
      <Show on={phase === 1}>
        <Txt x={282} y={76} s={8.5} w={600} c={C.muted} mono>HMAC-SHA256(secret, t.body)</Txt>
        <Txt x={282} y={94} s={9} w={700} c={C.ok}>= v1 ✓ signature verified</Txt>
        <Chip x={282} y={108} w={70} h={22} tone="ok" s={9} mono>200</Chip>
      </Show>
      <Show on={phase === 2}>
        <Chip x={282} y={64} w={60} h={20} tone="red" s={9} mono>503</Chip>
        <Txt x={282} y={106} s={8.5} w={700} c={C.amber}>retry in 1m · 5m · 15m · 1h</Txt>
        {['1m', '5m', '15m', '1h'].map((t, i) => (
          <motion.circle key={t} cx={290 + i * 34} cy={128} r={5} initial={{ fill: C.card }} animate={{ fill: C.amber }}
            transition={{ delay: 0.4 + i * 0.35 }} stroke={C.amber} strokeWidth={1.5} />
        ))}
      </Show>
      <Show on={phase === 3}>
        <Txt x={282} y={74} s={8.5} w={700} c={C.muted}>nothing lost:</Txt>
        <Txt x={282} y={94} s={8.5} w={600} c={C.text} mono>GET /payments/events</Txt>
        <Txt x={282} y={110} s={8.5} w={600} c={C.text} mono>?since=10:00</Txt>
        <Tick x={446} y={52} r={9} />
      </Show>

      <Show on={phase === 3}>
        <rect x={14} y={194} width={452} height={60} rx={12} fill={C.card} stroke={C.line} />
        {['payment.pending', 'payment.succeeded', 'payout.completed'].map((e, i) => (
          <g key={e}>
            <Txt x={30 + i * 150} y={220} s={8.5} w={700} mono>{e}</Txt>
            <Txt x={30 + i * 150} y={238} s={8} w={500} c={C.muted}>{['10:01', '10:04', '10:12'][i]} · de-duped</Txt>
          </g>
        ))}
      </Show>
      <Show on={phase !== 3}>
        <Txt x={14} y={222} s={9} w={600} c={C.muted}>De-dupe on (event, id, status) — deliveries can repeat.</Txt>
      </Show>

      <Caption x={14} y={296} w={452} steps={HOOK_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Merchant dashboard ───────────────────────────────────────────────────
   "Watch every payment settle, check your balance, request withdrawals, and
   raise disputes — plus your API keys, webhook URL and secret, allowed-IP
   list, and the last webhook deliveries with their response codes." */
const DASH_STEPS = [
  'Watch every payment settle',
  'Check your balance, request a withdrawal',
  'Raise a dispute',
  'API keys, webhook secret, allowed IPs',
  'The last webhook deliveries and their codes',
] as const;

const NAV = ['Payments', 'Balance', 'Disputes', 'API keys', 'Webhooks'] as const;

export function DashboardArt() {
  const { ref, phase } = useStory([2400, 2400, 2200, 2400, 2800]);
  return (
    <Stage svgRef={ref} w={480} h={340} label="The merchant dashboard: payments settling, your balance and withdrawals, disputes, API keys with the webhook secret and allowed IPs, and the webhook delivery log with response codes.">
      <Card x={12} y={12} w={456} h={262} r={14} />
      <rect x={12} y={12} width={456} height={28} rx={14} fill={C.panel} />
      <rect x={12} y={30} width={456} height={10} fill={C.panel} />
      {['#ff5f56', '#ffbd2e', '#27c93f'].map((c, i) => <circle key={c} cx={28 + i * 12} cy={26} r={3.5} fill={c} />)}
      <Txt x={240} y={30} s={8.5} w={600} c={C.faint} a="middle">merchant.fastkesh.com</Txt>
      <rect x={12} y={40} width={110} height={234} fill={C.panel} />
      {NAV.map((n, i) => (
        <g key={n}>
          <motion.rect x={20} y={52 + i * 30} width={94} height={24} rx={7} initial={false} animate={{ fill: i === phase ? C.blueSoft : 'rgba(0,0,0,0)' }} />
          <Txt x={32} y={68 + i * 30} s={9.5} w={i === phase ? 800 : 600} c={i === phase ? C.blue : C.muted}>{n}</Txt>
        </g>
      ))}

      <motion.g key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
        {phase === 0 && [['order-10434', '৳1,904.21', 'paid'], ['order-10433', '৳1,142.58', 'pending'], ['order-10432', '৳2,856.47', 'paid'], ['order-10431', '৳6,213.10', 'paid']].map(([o, a, s], i) => (
          <g key={o}>
            <rect x={136} y={54 + i * 48} width={318} height={38} rx={9} fill={C.card} stroke={C.line} />
            <Txt x={150} y={77 + i * 48} s={9.5} w={600} mono>{o}</Txt>
            <Txt x={270} y={77 + i * 48} s={9.5} w={700} mono>{a}</Txt>
            <Chip x={378} y={63 + i * 48} w={66} h={20} tone={s === 'paid' ? 'ok' : 'amber'} s={8.5}>{i === 1 ? 'pending' : s}</Chip>
          </g>
        ))}
        {phase === 1 && (
          <>
            <Txt x={140} y={70} s={9} w={800} c={C.faint} letterSpacing="0.05em">USD BALANCE</Txt>
            <Txt x={140} y={104} s={26} w={800}>$12,504.95</Txt>
            <Txt x={140} y={124} s={9} w={600} c={C.muted}>available · $0.00 reserved</Txt>
            <motion.rect x={140} y={146} width={150} height={30} rx={9} fill={C.blue} animate={{ scale: [1, 0.96, 1] }} transition={{ delay: 1, duration: 0.3 }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            <Txt x={215} y={165} s={10} w={800} c="#fff" a="middle">Request withdrawal</Txt>
            <Txt x={140} y={206} s={9} w={600} c={C.muted}>USDT on TRON · or a Bangladeshi bank in taka</Txt>
          </>
        )}
        {phase === 2 && (
          <>
            <Txt x={140} y={70} s={11} w={800}>Raise a dispute</Txt>
            <rect x={140} y={84} width={300} height={30} rx={8} fill={C.card} stroke={C.line} />
            <Txt x={152} y={103} s={9.5} w={600} mono>order-10431 · ৳6,213.10</Txt>
            <rect x={140} y={124} width={300} height={56} rx={8} fill={C.card} stroke={C.line} />
            <Txt x={152} y={144} s={9} w={500} c={C.muted}>Customer says the goods never arrived…</Txt>
            <rect x={140} y={192} width={110} height={28} rx={8} fill={C.term} />
            <Txt x={195} y={210} s={9.5} w={800} c="#fff" a="middle">Submit</Txt>
          </>
        )}
        {phase === 3 && (
          <>
            {[['API key', 'sk_live_9Qe…  ••••••••', true], ['Webhook URL', 'https://shop.example/hooks', false], ['Webhook secret', 'whsec_••••••••••••', true], ['Allowed IPs', '203.0.113.7, 198.51.100.4', false]].map(([k, v, l], i) => (
              <g key={k as string}>
                <Txt x={140} y={70 + i * 48} s={8.5} w={800} c={C.faint}>{(k as string).toUpperCase()}</Txt>
                <rect x={140} y={76 + i * 48} width={312} height={24} rx={7} fill={C.panel} stroke={C.line} />
                {l && <Lock x={152} y={88 + i * 48} color={C.blue} />}
                <Txt x={l ? 164 : 150} y={92 + i * 48} s={9} w={600} mono>{v as string}</Txt>
              </g>
            ))}
          </>
        )}
        {phase === 4 && [['payment.succeeded', '200', '10:04'], ['payout.completed', '200', '10:12'], ['payment.pending', '500', '10:15'], ['payment.pending', '200', '10:16']].map(([e, s, t], i) => (
          <g key={i}>
            <rect x={136} y={54 + i * 48} width={318} height={38} rx={9} fill={C.card} stroke={C.line} />
            <Txt x={150} y={77 + i * 48} s={9.5} w={600} mono>{e}</Txt>
            <Txt x={330} y={77 + i * 48} s={9} w={500} c={C.muted} mono>{t}</Txt>
            <Chip x={392} y={63 + i * 48} w={50} h={20} tone={s === '200' ? 'ok' : 'red'} s={8.5} mono>{s}</Chip>
          </g>
        ))}
      </motion.g>

      <Caption x={12} y={292} w={456} steps={DASH_STEPS} phase={phase} />
    </Stage>
  );
}
