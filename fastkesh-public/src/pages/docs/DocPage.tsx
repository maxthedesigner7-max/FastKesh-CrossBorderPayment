import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import DocMarkdown from '../../components/DocMarkdown';
import DocHero from '../../components/docHero';
import { DOC_ORDER, getDocContent, hasDoc } from '../../lib/docs';

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export default function DocPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { hash } = useLocation();
  const articleRef = useRef<HTMLElement>(null);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState('');

  const valid = hasDoc(slug);
  const content = valid ? getDocContent(slug) : '';

  // Build the "On this page" list from the rendered headings, and keep the
  // current section highlighted as you scroll.
  useEffect(() => {
    if (!articleRef.current) return;
    const headings = Array.from(
      articleRef.current.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id]'),
    );
    setToc(
      headings.map((h) => ({
        id: h.id,
        text: h.textContent?.trim() ?? '',
        level: h.tagName === 'H3' ? 3 : 2,
      })),
    );
    if (headings.length === 0) return;

    const seen = new Map<string, boolean>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set((e.target as HTMLElement).id, e.isIntersecting);
        const firstVisible = headings.find((h) => seen.get(h.id));
        if (firstVisible) setActiveId(firstVisible.id);
      },
      { rootMargin: '-96px 0px -70% 0px' },
    );
    headings.forEach((h) => obs.observe(h));
    return () => obs.disconnect();
  }, [slug, content]);

  // Honour an anchor from a cross-doc link (e.g. /docs/merchant-api#webhooks).
  // The page is lazy-loaded, so the target may not exist on the first tick —
  // retry briefly until it does.
  useEffect(() => {
    if (!hash) return;
    const id = decodeURIComponent(hash.slice(1));
    let tries = 0;
    let timer = 0;
    const tick = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (tries++ < 20) timer = window.setTimeout(tick, 50);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [hash, slug]);

  if (!valid) return <Navigate to="/docs" replace />;

  const idx = DOC_ORDER.findIndex((d) => d.slug === slug);
  const prev = idx > 0 ? DOC_ORDER[idx - 1] : null;
  const next = idx < DOC_ORDER.length - 1 ? DOC_ORDER[idx + 1] : null;

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_180px] xl:gap-12">
      <article ref={articleRef} className="min-w-0 max-w-3xl">
        <DocHero slug={slug} />
        <DocMarkdown content={content} />

        <div className="mt-16 pt-8 border-t border-slate-100 grid sm:grid-cols-2 gap-4">
          {prev ? (
            <Link
              to={`/docs/${prev.slug}`}
              className="group rounded-2xl border border-slate-100 p-5 hover:border-primary/40 transition-colors"
            >
              <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <ArrowLeft size={12} /> Previous
              </span>
              <span className="mt-1 block font-black text-slate-900 group-hover:text-primary transition-colors">
                {prev.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              to={`/docs/${next.slug}`}
              className="group rounded-2xl border border-slate-100 p-5 text-right hover:border-primary/40 transition-colors sm:col-start-2"
            >
              <span className="flex items-center justify-end gap-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                Next <ArrowRight size={12} />
              </span>
              <span className="mt-1 block font-black text-slate-900 group-hover:text-primary transition-colors">
                {next.title}
              </span>
            </Link>
          )}
        </div>
      </article>

      <aside className="hidden xl:block">
        <div className="sticky top-28">
          {toc.length > 0 && (
            <>
              <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                On this page
              </p>
              <ul className="space-y-1.5 border-l border-slate-100">
                {toc.map((item) => {
                  const active = item.id === activeId;
                  return (
                    <li key={item.id} className={item.level === 3 ? 'pl-6' : 'pl-3'}>
                      <a
                        href={`#${item.id}`}
                        className={`-ml-px block border-l-2 pl-2.5 text-xs font-semibold leading-snug transition-colors ${
                          active
                            ? 'border-primary text-primary'
                            : 'border-transparent text-slate-500 hover:text-primary'
                        }`}
                      >
                        {item.text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <p className="mt-6 pl-3 text-[11px] text-slate-400 leading-relaxed">
            Source:&nbsp;
            <code className="text-slate-500">docs/{slug}.md</code>
          </p>
        </div>
      </aside>
    </div>
  );
}
