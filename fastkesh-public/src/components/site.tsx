import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Appear, Reveal } from './motion';

export { Reveal, Appear, Stagger, Item, CountUp, Marquee } from './motion';

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}

/* Section heading block: eyebrow pill, display heading, one-line lede. */
export function Heading({
  eyebrow,
  title,
  lede,
  center = false,
  className = '',
}: {
  eyebrow?: string;
  title?: ReactNode;
  lede?: ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <Reveal className={`max-w-2xl ${center ? 'mx-auto text-center' : ''} ${className}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      {title && (
        <h2 className="mt-5 text-3xl leading-[1.1] text-balance sm:text-4xl md:text-[2.75rem]">{title}</h2>
      )}
      {lede && <p className="mt-4 text-base leading-relaxed text-slate-600 md:text-lg">{lede}</p>}
    </Reveal>
  );
}

/* A standard content section: heading block, then children. */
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
    <section id={id} className={`relative py-20 md:py-28 ${className}`}>
      <div className="section">
        {(eyebrow || title || lede) && (
          <Heading eyebrow={eyebrow} title={title} lede={lede} center={center} className="mb-12 md:mb-14" />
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
      <h3 className="mt-4 text-base font-bold text-ink">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{children}</p>
    </div>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <div className="font-display text-3xl font-extrabold tracking-tight text-ink tabular-nums">{value}</div>
      <div className="mt-1 text-sm text-slate-600">{label}</div>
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
    <header className="relative overflow-hidden border-b border-line">
      <div className="aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="bg-grid absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className={`section relative pt-36 pb-16 md:pt-44 md:pb-24 ${
          art ? 'grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center' : 'text-center'
        }`}
      >
        <Appear>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1
            className={`mt-5 text-4xl leading-[1.05] text-balance sm:text-5xl md:text-[3.5rem] ${
              art ? 'max-w-2xl' : 'mx-auto max-w-3xl'
            }`}
          >
            {title}
          </h1>
          {lede && (
            <p
              className={`mt-5 text-lg leading-relaxed text-slate-600 ${art ? 'max-w-xl' : 'mx-auto max-w-2xl'}`}
            >
              {lede}
            </p>
          )}
          {children && (
            <div className={`mt-8 flex flex-wrap gap-3 ${art ? '' : 'justify-center'}`}>{children}</div>
          )}
        </Appear>
        {art && (
          <Appear>
            <div className="art-frame">{art}</div>
          </Appear>
        )}
      </div>
    </header>
  );
}

const CTA_STEPS = [
  { n: '01', t: 'Apply', d: 'A short form' },
  { n: '02', t: 'We verify', d: 'KYB review, terms set' },
  { n: '03', t: 'Go live', d: 'Keys issued, sandbox on' },
];

export function CTA({
  title = 'Start collecting in Bangladesh',
  body = 'Every application is read by the team. Most hear back within a couple of working days.',
}: {
  title?: string;
  body?: string;
}) {
  return (
    <section className="relative py-20 md:py-28">
      <div className="section">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl px-6 py-14 text-center md:px-12 md:py-20">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(60% 90% at 50% 0%, rgba(132,204,22,0.35), transparent 70%), linear-gradient(160deg, #0f5132 0%, #0b3b28 55%, #082a1d 100%)',
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px)',
                backgroundSize: '22px 22px',
                maskImage: 'radial-gradient(70% 70% at 50% 0%, #000 20%, transparent 75%)',
                WebkitMaskImage: 'radial-gradient(70% 70% at 50% 0%, #000 20%, transparent 75%)',
              }}
              aria-hidden="true"
            />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-3xl !text-white text-balance sm:text-4xl md:text-5xl">{title}</h2>
              <p className="mx-auto mt-4 max-w-lg text-emerald-100/80">{body}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link
                  to="/apply"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-forest shadow-lg shadow-black/20 transition-transform hover:-translate-y-px"
                >
                  Apply now <ArrowRight size={16} />
                </Link>
                <Link
                  to="/how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  How it works
                </Link>
              </div>
              <div className="mx-auto mt-12 grid max-w-2xl gap-3 sm:grid-cols-3">
                {CTA_STEPS.map((s) => (
                  <div key={s.n} className="rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-left backdrop-blur">
                    <div className="font-mono text-[11px] font-bold text-lime">{s.n}</div>
                    <div className="mt-1 text-sm font-bold text-white">{s.t}</div>
                    <div className="text-xs text-emerald-100/70">{s.d}</div>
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
