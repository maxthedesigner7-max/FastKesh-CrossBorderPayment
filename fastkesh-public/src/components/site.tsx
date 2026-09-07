import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/*
 * Gentle fade + rise on mount. Pure CSS (see .reveal in index.css) so the
 * resting state is always the final, visible state — nothing is parked waiting
 * on an observer, and prefers-reduced-motion turns it off entirely.
 *
 * `delay` is accepted for call-site readability but intentionally not applied:
 * a stagger delay would leave items briefly parked invisible.
 */
export function Reveal({
  children,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return <div className={`reveal ${className}`}>{children}</div>;
}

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
          <div className={`max-w-2xl mb-14 ${center ? 'mx-auto text-center' : ''}`}>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            {title && (
              <h2 className="mt-4 text-3xl md:text-4xl leading-[1.15] text-balance">{title}</h2>
            )}
            {lede && <p className="mt-4 text-lg text-slate-600 leading-relaxed">{lede}</p>}
          </div>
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
    <div className="card h-full">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Icon size={18} />
      </span>
      <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{children}</p>
    </div>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">{value}</div>
      <div className="mt-1 text-sm text-slate-500">{label}</div>
    </div>
  );
}

/* Sub-page hero. */
export function PageHero({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="bg-wash border-b border-slate-100">
      <div className="section pt-36 pb-16 md:pt-40 md:pb-20">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="mt-4 text-4xl md:text-5xl leading-[1.1] text-slate-900 text-balance max-w-3xl">
          {title}
        </h1>
        {lede && <p className="mt-5 text-lg md:text-xl text-slate-600 leading-relaxed max-w-2xl">{lede}</p>}
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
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
        <div className="rounded-2xl bg-ink px-8 py-14 md:px-14 md:py-16 text-center">
          <h2 className="text-3xl md:text-4xl text-white text-balance">{title}</h2>
          <p className="mt-4 text-slate-300 max-w-xl mx-auto leading-relaxed">{body}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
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
      </div>
    </section>
  );
}
