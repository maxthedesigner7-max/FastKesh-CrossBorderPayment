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
          <Reveal className={`max-w-2xl mb-14 ${center ? 'mx-auto text-center' : ''}`}>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            {title && (
              <h2 className="mt-4 text-3xl md:text-4xl leading-[1.15] text-balance">{title}</h2>
            )}
            {lede && <p className="mt-4 text-lg text-slate-600 leading-relaxed">{lede}</p>}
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
      <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{children}</p>
    </div>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <div className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">{value}</div>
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
    <header className="relative overflow-hidden border-b border-slate-100 bg-wash">
      <div className="bg-dots absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className={`section relative pt-36 pb-16 md:pt-40 md:pb-20 ${
          art ? 'grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center' : ''
        }`}
      >
        <Appear>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="mt-4 text-4xl md:text-5xl leading-[1.1] text-slate-900 text-balance max-w-3xl">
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

export function CTA({
  title = 'Ready to collect in Bangladesh?',
  body = 'Tell us about your business. We review every application and get back to you.',
}: {
  title?: string;
  body?: string;
}) {
  return (
    <section className="py-20 md:py-28">
      <div className="section">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl bg-ink px-8 py-14 md:px-14 md:py-16 text-center">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-30 blur-3xl"
              style={{ background: 'radial-gradient(circle, #3b6be0, transparent 70%)' }}
              aria-hidden="true"
            />
            <h2 className="relative text-3xl md:text-4xl text-white text-balance">{title}</h2>
            <p className="relative mt-4 text-slate-300 max-w-xl mx-auto leading-relaxed">{body}</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/apply" className="btn-primary">
                Apply <ArrowRight size={16} />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-5 py-2.5 font-semibold text-white hover:bg-white/10 transition-colors"
              >
                How it works
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
