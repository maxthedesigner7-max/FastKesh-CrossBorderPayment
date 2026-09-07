import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Store, Terminal, Users, Smartphone, Settings2 } from 'lucide-react';
import type { ComponentType } from 'react';
import { Appear, Reveal, Stagger, Item } from '../../components/site';
import { PlatformMapArt } from '../../components/docsArt';
import { DOC_ORDER } from '../../lib/docs';

const ICONS: Record<string, ComponentType<{ size?: number }>> = {
  'platform-overview': BookOpen,
  'admin-guide': Settings2,
  'merchant-guide': Store,
  'merchant-api': Terminal,
  'agent-guide': Users,
  'agent-sms-forwarder': Smartphone,
};

const GROUPS = ['Platform', 'Merchants', 'Agents'] as const;

const BY_ROLE = [
  { t: 'I integrate payments', d: 'Merchant guide + API reference', to: '/docs/merchant-guide', icon: Store },
  { t: 'I run a float / agent team', d: 'Agent guide + the SMS forwarder', to: '/docs/agent-guide', icon: Users },
  { t: 'I run operations', d: 'The operations runbook', to: '/docs/admin-guide', icon: Settings2 },
];

export default function DocsHome() {
  const start = DOC_ORDER[0];
  return (
    <div className="pb-8">
      {/* hero */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-wash">
        <div className="bg-dots absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="section relative grid gap-10 pt-36 pb-16 md:pt-40 lg:grid-cols-[1fr_0.95fr] lg:items-center">
          <Appear>
            <span className="eyebrow">Documentation</span>
            <h1 className="mt-4 text-4xl md:text-5xl leading-[1.1] text-slate-900 text-balance">
              Understand FastKesh in one sitting
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Operator-level guides — how the platform works, and how merchants, agents and
              operations use it. Plain language, diagrams, no assumed background.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to={`/docs/${start.slug}`} className="btn-primary">
                Start with the overview <ArrowRight size={16} />
              </Link>
              <Link to="/docs/merchant-api" className="btn-outline">
                API reference
              </Link>
            </div>
          </Appear>
          <Appear className="fk-float-slow">
            <div className="rounded-2xl bg-white/70 p-3 ring-1 ring-slate-100">
              <PlatformMapArt />
            </div>
          </Appear>
        </div>
      </section>

      {/* start here */}
      <section className="section py-14">
        <Reveal>
          <Link
            to={`/docs/${start.slug}`}
            className="group grid gap-4 rounded-2xl border border-primary/30 bg-primary-soft/50 p-6 transition-colors hover:border-primary/60 sm:grid-cols-[auto_1fr_auto] sm:items-center"
          >
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-white text-primary ring-1 ring-primary/20">
              <BookOpen size={22} />
            </span>
            <span>
              <span className="text-xs font-bold uppercase tracking-widest text-primary">Start here</span>
              <span className="mt-1 block text-lg font-bold text-slate-900">{start.title}</span>
              <span className="mt-1 block text-sm text-slate-600">{start.blurb}</span>
            </span>
            <ArrowRight size={20} className="text-primary transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </section>

      {/* all guides, grouped */}
      <section className="section pb-14">
        {GROUPS.map((group) => {
          const docs = DOC_ORDER.filter((d) => d.group === group);
          if (!docs.length) return null;
          return (
            <div key={group} className="mb-10">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-400">
                {group}
              </h2>
              <Stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {docs.map((d) => {
                  const Icon = ICONS[d.slug] ?? BookOpen;
                  return (
                    <Item key={d.slug}>
                      <Link to={`/docs/${d.slug}`} className="card card-lift group block h-full">
                        <span className="icon-tile">
                          <Icon size={18} />
                        </span>
                        <div className="mt-4 flex items-center gap-1.5 font-bold text-slate-900">
                          {d.title}
                          <ArrowRight size={14} className="text-primary opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d.blurb}</p>
                      </Link>
                    </Item>
                  );
                })}
              </Stagger>
            </div>
          );
        })}
      </section>

      {/* by role */}
      <section className="bg-slate-50 py-14">
        <div className="section">
          <h2 className="mb-6 text-sm font-bold uppercase tracking-widest text-slate-400">
            Jump in by role
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {BY_ROLE.map((r) => (
              <Reveal key={r.t}>
                <Link to={r.to} className="card card-lift group flex h-full items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                    <r.icon size={18} />
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900">{r.t}</span>
                    <span className="mt-0.5 block text-sm text-slate-600">{r.d}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
