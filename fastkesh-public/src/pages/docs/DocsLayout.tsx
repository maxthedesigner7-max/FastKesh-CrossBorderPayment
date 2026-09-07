import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { DOC_ORDER } from '../../lib/docs';
import type { DocMeta } from '../../lib/docs';

const GROUPS: DocMeta['group'][] = ['Platform', 'Merchants', 'Agents'];

function navLinkClass({ isActive }: { isActive: boolean }) {
  return [
    'block rounded-xl px-3 py-2 text-sm font-bold transition-colors',
    isActive
      ? 'bg-primary/10 text-primary'
      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50',
  ].join(' ');
}

function SidebarNav() {
  return (
    <nav className="space-y-6">
      {GROUPS.map((group) => {
        const docs = DOC_ORDER.filter((d) => d.group === group);
        if (docs.length === 0) return null;
        return (
          <div key={group}>
            <p className="px-3 mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
              {group}
            </p>
            <div className="space-y-1">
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
    <div className="pt-32 pb-24 bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <BookOpen size={22} />
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900 leading-tight tracking-tight">Documentation</p>
            <p className="text-sm text-slate-500">How FastKesh works, and how to build on it.</p>
          </div>
        </div>

        <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-28">
              <SidebarNav />
            </div>
          </aside>

          {/* Mobile disclosure */}
          <details className="lg:hidden mb-8 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
            <summary className="text-sm font-black text-slate-900 cursor-pointer">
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
