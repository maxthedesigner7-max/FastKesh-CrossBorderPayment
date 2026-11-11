import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, FileText, Mail, Sparkles } from 'lucide-react';
import { Appear, Eyebrow, Reveal } from './site';

export type LegalSection = {
  id: string;
  title: string;
  /* one-sentence plain-language summary */
  short: string;
  body: ReactNode;
};

/* Shared typography for legal body copy. */
export function P({ children }: { children: ReactNode }) {
  return <p className="mt-3 leading-relaxed text-slate-600">{children}</p>;
}

export function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((x, i) => (
        <li key={i} className="flex gap-3 leading-relaxed text-slate-600">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

export function Term({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-ink">{children}</strong>;
}

export default function LegalPage({
  eyebrow,
  title,
  lede,
  updated,
  sections,
  other,
}: {
  eyebrow: string;
  title: ReactNode;
  lede: string;
  updated: string;
  sections: LegalSection[];
  other: { to: string; label: string };
}) {
  const [active, setActive] = useState(sections[0]?.id);

  /* highlight the section being read */
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-110px 0px -60% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [sections]);

  return (
    <>
      <header className="relative overflow-hidden border-b border-line">
        <div className="aurora" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="bg-grid absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="section relative pt-36 pb-14 md:pt-44 md:pb-16">
          <Appear>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="mt-5 max-w-3xl text-4xl leading-[1.05] sm:text-5xl md:text-[3.25rem]">{title}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">{lede}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
              <span className="tag !text-xs">
                <CalendarDays size={13} /> Effective {updated}
              </span>
              <Link to={other.to} className="tag !text-xs hover:text-primary-dark">
                <FileText size={13} /> {other.label}
              </Link>
            </div>
          </Appear>
        </div>
      </header>

      <div className="section grid gap-12 py-14 md:py-20 lg:grid-cols-[240px_1fr] lg:gap-16">
        {/* contents */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Contents</div>
          <nav className="mt-4 flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="Contents">
            {sections.map((s, i) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  history.replaceState(null, '', `#${s.id}`);
                }}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg border-l-2 px-3 py-1.5 text-sm transition-colors ${
                  active === s.id
                    ? 'border-primary bg-primary-soft font-semibold text-primary-dark'
                    : 'border-transparent text-slate-500 hover:text-ink'
                }`}
              >
                <span className="font-mono text-[11px] text-slate-400">{String(i + 1).padStart(2, '0')}</span>
                {s.title}
              </a>
            ))}
          </nav>
        </aside>

        <article className="min-w-0 max-w-3xl">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28 border-b border-line pb-10 pt-2 [&:not(:first-child)]:pt-10 last:border-0">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-sm font-bold text-primary">{String(i + 1).padStart(2, '0')}</span>
                <h2 className="text-2xl leading-tight md:text-[1.75rem]">{s.title}</h2>
              </div>
              <div className="mt-4 flex gap-3 rounded-xl border border-primary/20 bg-primary-soft px-4 py-3 text-sm text-ink">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-primary" />
                <span>
                  <span className="font-semibold">In short: </span>
                  {s.short}
                </span>
              </div>
              <div className="mt-2">{s.body}</div>
            </section>
          ))}

          <Reveal className="mt-10">
            <div className="flex flex-col items-start gap-5 rounded-2xl border border-line bg-mist p-6 sm:flex-row sm:items-center">
              <span className="icon-tile">
                <Mail size={19} />
              </span>
              <div className="flex-1">
                <div className="font-display text-lg font-extrabold text-ink">Questions about this page?</div>
                <p className="text-sm text-slate-600">Write to us and a person on the team will reply.</p>
              </div>
              <a href="mailto:hello@fastkesh.com" className="btn-primary">
                hello@fastkesh.com <ArrowRight size={15} />
              </a>
            </div>
          </Reveal>
        </article>
      </div>
    </>
  );
}
