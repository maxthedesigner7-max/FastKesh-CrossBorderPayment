import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowLeft, BookOpen, Store, Users } from 'lucide-react';
import type { ComponentType } from 'react';
import { DOC_ORDER } from '../../lib/docs';
import type { DocMeta } from '../../lib/docs';

const GROUPS: { name: DocMeta['group']; icon: ComponentType<{ size?: number }> }[] = [
  { name: 'Platform', icon: BookOpen },
  { name: 'Merchants', icon: Store },
  { name: 'Agents', icon: Users },
];

function navLinkClass({ isActive }: { isActive: boolean }) {
  return [
    'block rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors',
    isActive ? 'bg-primary/10 text-primary' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900',
  ].join(' ');
}

function SidebarNav() {
  return (
    <nav className="space-y-6">
      {GROUPS.map(({ name, icon: Icon }) => {
        const docs = DOC_ORDER.filter((d) => d.group === name);
        if (docs.length === 0) return null;
        return (
          <div key={name}>
            <p className="mb-2 flex items-center gap-1.5 px-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
              <Icon size={12} />
              {name}
            </p>
            <div className="space-y-0.5">
              {docs.map((doc) => (
                <NavLink key={doc.slug} to={`/docs/${doc.slug}`} className={navLinkClass} end>
                  {doc.title}
                </NavLink>
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export default function DocsLayout() {
  return (
    <div className="min-h-screen bg-white pb-24 pt-32">
      <div className="mx-auto max-w-7xl px-6">
        <Link
          to="/docs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-primary"
        >
          <ArrowLeft size={14} />
          All documentation
        </Link>

        <div className="mt-10 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
          <aside className="hidden lg:block">
            <div className="sticky top-28">
              <SidebarNav />
            </div>
          </aside>

          <details className="mb-8 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 lg:hidden">
            <summary className="cursor-pointer text-sm font-black text-slate-900">
              Browse documentation
            </summary>
            <div className="pt-4">
              <SidebarNav />
            </div>
          </details>

          <main className="min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
