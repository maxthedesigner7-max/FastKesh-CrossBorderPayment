import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHero, Section, Reveal, Stagger, Item } from '../components/site';
import { FocusArt, PrepositionArt, ComplianceArt } from '../components/art/about';
import { NarrowVignette, NoInventedVignette, ProvableVignette } from '../components/art/vignettes';

const IDEA = [
  { t: 'Cross-border is slow by default', d: 'Real money travels before anyone is paid, and cards barely work here.' },
  { t: 'Agents keep USD ready', d: 'Local agents hold pre-funded USD and accept the customer’s taka.' },
  { t: 'Only a ledger entry moves', d: 'You see USD in seconds. Agents settle with us later, in batches.' },
];

const NOT_ONBOARDED = ['Gambling & betting', 'Adult content', 'Unlicensed forex', 'Crypto exchanges', 'Unlicensed lending'];

const PRINCIPLES = [
  {
    Art: NarrowVignette,
    t: 'Narrow on purpose',
    d: 'One market, done well, beats a shallow footprint across many. Bangladesh is what we operate today.',
  },
  {
    Art: NoInventedVignette,
    t: 'No invented numbers',
    d: 'Figures on this site are illustrative and labelled. We don’t publish performance stats we can’t stand behind.',
  },
  {
    Art: ProvableVignette,
    t: 'Money is provable',
    d: 'Every balance is derived from an append-only ledger. Settlement is atomic. Every admin action is audited.',
  },
];

export default function About() {
  return (
    <>
      <PageHero
        eyebrow="About"
        title={<>A focused way to get paid <span className="text-gradient">from Bangladesh</span></>}
        lede="One job, done well: let businesses abroad collect from Bangladesh and hold USD — no local entity, card rails or treasury team."
        art={<FocusArt />}
      />

      <Section eyebrow="The idea" title="Pre-position the money, move only a ledger entry">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <Stagger className="space-y-3">
          {IDEA.map((x, i) => (
            <Item key={x.t}>
              <div className="flex gap-4 rounded-xl border border-line bg-mist p-4">
                <span className="icon-tile-sm !h-8 !w-8 font-mono text-sm font-bold">
                  {i + 1}
                </span>
                <div>
                  <div className="font-semibold text-ink">{x.t}</div>
                  <div className="text-sm text-slate-600">{x.d}</div>
                </div>
              </div>
            </Item>
          ))}
        </Stagger>
        <Reveal delay={0.05}>
          <div className="art-frame">
            <PrepositionArt />
          </div>
        </Reveal>
        </div>
      </Section>

      <Section className="bg-mist" eyebrow="How we build" title="What we hold ourselves to">
        <Stagger className="grid gap-4 md:grid-cols-3">
          {PRINCIPLES.map((c) => (
            <Item key={c.t}>
              <div className="card card-lift h-full">
                <div className="-mx-2 -mt-2 rounded-lg bg-mist p-1 ring-1 ring-line">
                  <c.Art />
                </div>
                <div className="mt-4 text-sm font-bold text-ink">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.d}</p>
              </div>
            </Item>
          ))}
        </Stagger>
      </Section>

      <Section eyebrow="Compliance" title="Who we work with">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <p className="text-lg leading-relaxed text-slate-600">
              Every merchant is reviewed before going live. We don’t onboard:
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {NOT_ONBOARDED.map((x) => (
                <span key={x} className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-sm text-red-600">
                  {x}
                </span>
              ))}
            </div>
            <p className="mt-5 text-sm text-slate-500">Not sure if you fit? Ask us in the application.</p>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="art-frame">
              <ComplianceArt />
            </div>
          </Reveal>
        </div>
      </Section>

      <Section className="bg-mist" center title="Get in touch">
        <p className="mx-auto max-w-xl leading-relaxed text-slate-600">
          The application form goes straight to the team. For anything else:{' '}
          <a href="mailto:hello@fastkesh.com" className="font-semibold text-primary hover:underline">
            hello@fastkesh.com
          </a>
          .
        </p>
        <div className="mt-8 flex justify-center">
          <Link to="/apply" className="btn-primary">
            Apply <ArrowRight size={16} />
          </Link>
        </div>
      </Section>
    </>
  );
}
