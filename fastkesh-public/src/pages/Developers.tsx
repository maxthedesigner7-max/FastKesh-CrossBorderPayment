import { Link } from 'react-router-dom';
import { ArrowRight, Terminal, Radio, FlaskConical, BookOpen } from 'lucide-react';
import { PageHero, Section, Reveal, Stagger, Item } from '../components/site';
import {
  IntegrationMapArt,
  PaymentStatesArt,
  WebhookFlowArt,
  IdempotentGlyph,
  HintGlyph,
  FeedGlyph,
  SandboxGlyph,
  ExactGlyph,
  RateGlyph,
} from '../components/developersArt';

const DOC_LINKS = [
  { title: 'Quickstart', desc: 'Create your first payment and follow it to settlement.', to: '/docs/merchant-api#quickstart', icon: FlaskConical },
  { title: 'API reference', desc: 'Every endpoint, field and error for the payment and settlement API.', to: '/docs/merchant-api', icon: Terminal },
  { title: 'Webhooks', desc: 'Verify signatures and handle payment and payout events reliably.', to: '/docs/merchant-api#webhooks', icon: Radio },
  { title: 'Platform overview', desc: 'How the atomic swap, FX, confirmation rails and settlement fit together.', to: '/docs/platform-overview', icon: BookOpen },
];

const BEHAVIOUR = [
  { Glyph: IdempotentGlyph, t: 'Idempotent create', d: 'POST a payment with an externalId you’ve used before and you get the existing payment back. Retries are safe.' },
  { Glyph: HintGlyph, t: 'Webhooks are hints', d: 'Deliveries are unordered and may repeat. Verify the HMAC, de-dupe on (event, id, status), and read the resource for truth.' },
  { Glyph: FeedGlyph, t: 'Events feed fallback', d: 'GET /api/v1/payments/events?since=… returns everything that changed since a timestamp — your safety net for a missed webhook.' },
  { Glyph: SandboxGlyph, t: 'Sandbox mode', d: 'Toggling sandbox runs the whole flow against mock rails with no real money. It regenerates your API key so traffic can’t mix.' },
  { Glyph: ExactGlyph, t: 'The exact amount', d: 'Show the customer the taka amount to the paisa. The unique marker is what makes automatic confirmation reliable.' },
  { Glyph: RateGlyph, t: 'Rate limit', d: 'Roughly one request per second per key. Over that you get a 429 — back off and retry.' },
];

export default function Developers() {
  return (
    <>
      <PageHero
        eyebrow="Developers"
        title="One REST integration. Signed webhooks. A sandbox from day one."
        lede="Accept payments from Bangladesh and settle in USD with clean endpoints, an idempotent create call, and a polling feed for anything a webhook misses."
        art={<IntegrationMapArt />}
      >
        <Link to="/docs/merchant-api" className="btn-primary">
          Read the API docs <ArrowRight size={16} />
        </Link>
        <Link to="/apply" className="btn-outline">
          Apply for a key
        </Link>
      </PageHero>

      <Section>
        <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
          <Reveal>
            <h2 className="text-2xl md:text-3xl text-slate-900">Explore the docs</h2>
            <div className="mt-6 space-y-3">
              {DOC_LINKS.map((d) => (
                <Link
                  key={d.title}
                  to={d.to}
                  className="group flex items-start gap-4 rounded-xl border border-slate-200 p-4 transition-colors hover:border-primary/50"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <d.icon size={18} />
                  </span>
                  <span>
                    <span className="flex items-center gap-1.5 font-bold text-slate-900">
                      {d.title}
                      <ArrowRight size={14} className="text-primary opacity-0 transition-opacity group-hover:opacity-100" />
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-600">{d.desc}</span>
                  </span>
                </Link>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <div className="overflow-hidden rounded-xl bg-[#0d1117] shadow-sm">
              <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
                <span className="ml-3 font-mono text-xs text-slate-400">create_payment.sh</span>
              </div>
              <pre className="overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-relaxed text-slate-300">
{`# Create a payment — returns a hosted checkout URL
curl -X POST https://api.fastkesh.com/api/v1/payments \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "externalId": "order-10432",
    "amount": 25.00,
    "targetCurrency": "BDT"
  }'`}
              </pre>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section className="bg-slate-50" eyebrow="Lifecycle" title="The states a payment moves through">
        <Reveal>
          <div className="card-soft">
            <PaymentStatesArt />
          </div>
        </Reveal>
        <p className="mt-6 text-sm text-slate-500">
          You watch this with webhooks (<span className="font-mono text-xs">payment.succeeded</span>,{' '}
          <span className="font-mono text-xs">payment.failed</span>,{' '}
          <span className="font-mono text-xs">payment.pending</span>) or by polling
          <span className="font-mono text-xs"> GET /api/v1/payments/&#123;id&#125;</span>.
        </p>
      </Section>

      <Section eyebrow="Delivery" title="Webhooks, with a fallback that never needs support">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <Reveal>
            <WebhookFlowArt />
          </Reveal>
          <Reveal delay={0.05}>
            <p className="leading-relaxed text-slate-600">
              FastKesh POSTs a signed JSON body on every state change and expects a quick{' '}
              <span className="font-semibold text-slate-800">2xx</span>. Anything else retries with
              backoff — roughly 1m, 5m, 15m, 1h. If every attempt fails, the{' '}
              <span className="font-semibold text-slate-800">events feed</span> lets you reconcile the
              exact set of changes you missed.
            </p>
          </Reveal>
        </div>
      </Section>

      <Section className="bg-slate-50" eyebrow="Good to know" title="How the integration behaves">
        <Stagger className="grid gap-4 md:grid-cols-3">
          {BEHAVIOUR.map((c) => (
            <Item key={c.t}>
              <div className="card card-lift h-full">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-soft">
                  <c.Glyph className="h-7 w-7" />
                </span>
                <div className="mt-4 text-sm font-bold text-slate-900">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.d}</p>
              </div>
            </Item>
          ))}
        </Stagger>
      </Section>
    </>
  );
}
