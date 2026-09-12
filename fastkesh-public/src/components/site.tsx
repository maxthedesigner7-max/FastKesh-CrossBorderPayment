import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Appear, Reveal } from './motion';

export { Reveal, Appear, Stagger, Item, CountUp, Marquee } from './motion';

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}

/* A standard content section: eyebrow + heading + optional lede, then children. */
export function Section({
  id,
  eyebrow,
  title,
  lede,
  children,
  className = '',
  center = false,
}: {
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
  className?: string;
  center?: boolean;
}) {
  return (
    <section id={id} className={`py-20 md:py-28 ${className}`}>
      <div className="section">
        {(eyebrow || title || lede) && (
          <Reveal className={`mb-14 ${center ? 'mx-auto text-center' : ''}`}>
            {/* the hairline that structures every section — the editorial rhythm */}
            <div className="rule mb-7" aria-hidden="true" />
            <div className={`max-w-2xl ${center ? 'mx-auto' : ''}`}>
              {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
              {title && (
                <h2 className="mt-5 text-4xl md:text-5xl leading-[1.04] tracking-[-0.03em] text-balance">
                  {title}
                </h2>
              )}
              {lede && <p className="mt-5 text-lg text-slate-600 leading-relaxed">{lede}</p>}
            </div>
          </Reveal>
        )}
        {children}
      </div>
    </section>
  );
}

export function FeatureCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="card card-lift h-full">
      <span className="icon-tile">
        <Icon size={19} />
      </span>
      <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{children}</p>
    </div>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <div className="text-3xl font-extrabold text-ink tracking-tight tabular-nums">{value}</div>
      <div className="mt-1 text-sm text-slate-500">{label}</div>
    </div>
  );
}

/* Sub-page hero — animates on mount (above the fold). */
export function PageHero({
  eyebrow,
  title,
  lede,
  children,
  art,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
  art?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden border-b border-ink/10 bg-wash">
      <div className="bg-dots absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className={`section relative pt-36 pb-16 md:pt-40 md:pb-20 ${
          art ? 'grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center' : ''
        }`}
      >
        <Appear>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          {/* A hero sharing the row with art has half the width, so it takes the
              smaller step — at the full scale a long title wraps to four lines. */}
          <h1
            className={`mt-5 leading-[1.02] tracking-[-0.03em] text-ink text-balance ${
              art ? 'text-4xl md:text-5xl max-w-xl' : 'text-5xl md:text-6xl max-w-4xl'
            }`}
          >
            {title}
          </h1>
          {lede && (
            <p className="mt-5 text-lg md:text-xl text-slate-600 leading-relaxed max-w-2xl">{lede}</p>
          )}
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </Appear>
        {art && (
          <Appear delay={0.15} className="fk-float-slow">
            {art}
          </Appear>
        )}
      </div>
    </header>
  );
}

const CTA_STEPS = [
  { n: '01', t: 'Apply', d: 'A short form — business, category, expected volume.' },
  { n: '02', t: 'We verify', d: 'KYB review, then we set your spread and terms.' },
  { n: '03', t: 'Go live', d: 'API key + webhook secret issued. Sandbox from day one.' },
];

export function CTA({
  title = 'Ready to collect in Bangladesh?',
  body = 'Tell us about your business. Every application is read by the team — most get a reply within a couple of working days.',
}: {
  title?: string;
  body?: string;
}) {
  return (
    <section className="py-20 md:py-28">
      <div className="section">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl bg-ink px-8 py-12 md:px-12 md:py-14">
            <div
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
              style={{ background: 'radial-gradient(circle, #0fa968, transparent 70%)' }}
              aria-hidden="true"
            />
            <div
              className="bg-grid pointer-events-none absolute inset-0 opacity-[0.06]"
              aria-hidden="true"
            />
            <div className="relative grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
              <div>
                <h2 className="text-4xl md:text-5xl text-white text-balance">{title}</h2>
                <p className="mt-4 max-w-md leading-relaxed text-slate-300">{body}</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  {/* accent, not ink — an ink button on this ink panel would vanish */}
                  <Link to="/apply" className="btn-accent">
                    Apply <ArrowRight size={16} />
                  </Link>
                  <Link
                    to="/how-it-works"
                    className="inline-flex items-center gap-2 rounded-md border-2 border-white/25 px-5 py-2.5 font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
                  >
                    How it works
                  </Link>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3 lg:gap-4">
                {CTA_STEPS.map((s) => (
                  <div key={s.n} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <div className="font-mono text-xs font-bold text-primary-soft">{s.n}</div>
                    <div className="mt-2 text-sm font-bold text-white">{s.t}</div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-400">{s.d}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
