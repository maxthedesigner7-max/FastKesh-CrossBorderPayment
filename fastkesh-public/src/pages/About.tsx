import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHero, Section, Reveal, Stagger, Item } from '../components/site';
import { SwapArt, LedgerArt } from '../components/illustrations';

export default function About() {
  return (
    <>
      <PageHero
        eyebrow="About"
        title="A focused way to get paid from Bangladesh"
        lede="FastKesh exists for one job: let a business abroad collect from customers in Bangladesh and hold the result in USD, without a local entity, card rails, or a treasury operation."
        art={<SwapArt />}
      />

      <Section eyebrow="The idea" title="Pre-position the money, move only a ledger entry">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <div className="space-y-4 text-slate-600 leading-relaxed">
              <p>
                Cross-border collection into Bangladesh is normally slow: real funds have to travel
                between countries before anyone is paid, and international cards barely work here.
              </p>
              <p>
                FastKesh works with a network of local agents who keep pre-funded USD balances. When a
                customer pays in taka, an agent absorbs it against their float, and a double-entry
                ledger moves the USD to the merchant in one transaction. Settlement between FastKesh
                and its agents happens separately, in batches, off the critical path — so the merchant
                sees a balance in seconds.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <LedgerArt />
          </Reveal>
        </div>
      </Section>

      <Section className="bg-slate-50" eyebrow="How we build" title="What we hold ourselves to">
        <Stagger className="grid gap-4 md:grid-cols-3">
          {[
            {
              t: 'Narrow on purpose',
              d: 'One market, done well, beats a shallow footprint across many. Bangladesh is what we operate today.',
            },
            {
              t: 'No invented numbers',
              d: 'Figures on this site are illustrative and labelled. We don’t publish performance stats we can’t stand behind.',
            },
            {
              t: 'Money is provable',
              d: 'Every balance is derived from an append-only ledger. Settlement is atomic. Every admin action is audited.',
            },
          ].map((c) => (
            <Item key={c.t}>
              <div className="card card-lift h-full">
                <div className="text-sm font-bold text-slate-900">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.d}</p>
              </div>
            </Item>
          ))}
        </Stagger>
      </Section>

      <Section eyebrow="Compliance" title="Who we work with">
        <p className="max-w-2xl text-slate-600 leading-relaxed">
          FastKesh reviews every merchant before an account goes live. We don’t onboard gambling,
          betting, adult content, unlicensed forex, crypto exchanges, or unlicensed lending. If
          you’re unsure whether your business fits, ask us in the application.
        </p>
      </Section>

      <Section className="bg-slate-50" center title="Get in touch">
        <p className="mx-auto max-w-xl text-slate-600 leading-relaxed">
          The fastest way to start a conversation is the application form — it goes straight to the
          team. For anything else, reach us at{' '}
          <a href="mailto:hello@fastkesh.com" className="font-semibold text-primary hover:underline">
            hello@fastkesh.com
          </a>
          .
        </p>
        <div className="mt-8">
          <Link to="/apply" className="btn-primary">
            Apply <ArrowRight size={16} />
          </Link>
        </div>
      </Section>
    </>
  );
}
