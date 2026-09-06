import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from 'antd';
import { Search, CornerDownLeft, ArrowRight } from 'lucide-react';

/**
 * CommandPalette — Cmd/Ctrl+K quick navigation.
 *
 * Props:
 *   open, onClose
 *   nav        — the portal's nav config: array of
 *                { path, label, icon } | { label, children: [...] }
 *   actions    — optional extra [{ label, icon, run }]
 *   onNavigate — (path) => void
 *   onSearch   — optional async (query) => Promise<[{ type, title, sub, url, id }]>.
 *                Results show as a "Results" group above the nav items.
 */
function flattenNav(nav) {
  const out = [];
  for (const item of nav || []) {
    if (item.children) {
      for (const c of item.children) {
        if (c.path) out.push({ label: c.label, path: c.path, icon: c.icon, section: item.label });
      }
    } else if (item.path) {
      out.push({ label: item.label, path: item.path, icon: item.icon });
    }
  }
  return out;
}

function score(q, text) {
  const t = text.toLowerCase();
  const s = q.toLowerCase();
  if (!s) return 1;
  if (t === s) return 100;
  if (t.startsWith(s)) return 60;
  if (t.includes(s)) return 30;
  // subsequence
  let qi = 0;
  for (let i = 0; i < t.length && qi < s.length; i++) if (t[i] === s[qi]) qi++;
  return qi === s.length ? 10 : 0;
}

export default function CommandPalette({ open, onClose, nav, actions = [], onNavigate, onSearch }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [remote, setRemote] = useState([]);
  const inputRef = useRef(null);

  // Server-side search (merchants, agents, transactions, …), debounced.
  useEffect(() => {
    if (!onSearch || q.trim().length < 2) { setRemote([]); return; }
    let cancelled = false;
    const t = setTimeout(() => {
      Promise.resolve(onSearch(q.trim()))
        .then((r) => { if (!cancelled) setRemote(Array.isArray(r) ? r : []); })
        .catch(() => { if (!cancelled) setRemote([]); });
    }, 200);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q, onSearch]);

  const items = useMemo(() => {
    const resultItems = remote.map((r, i) => ({
      key: 'res:' + (r.id ?? i),
      label: r.title,
      hint: r.type,
      sub: r.sub,
      run: () => r.url && onNavigate(r.url),
    }));
    const navItems = flattenNav(nav).map((n) => ({
      key: 'nav:' + n.path,
      label: n.label,
      hint: n.section,
      icon: n.icon,
      run: () => onNavigate(n.path),
    }));
    const actionItems = actions.map((a, i) => ({
      key: 'act:' + i, label: a.label, hint: 'Action', icon: a.icon, run: a.run,
    }));
    const local = [...navItems, ...actionItems];
    const filteredLocal = !q.trim()
      ? local
      : local
          .map((it) => ({ it, s: score(q, it.label) + (it.hint ? score(q, it.hint) * 0.3 : 0) }))
          .filter((x) => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .map((x) => x.it);
    return [...resultItems, ...filteredLocal];
  }, [nav, actions, q, onNavigate, remote]);

  useEffect(() => { setActive(0); }, [q, open]);
  useEffect(() => {
    if (open) {
      setQ('');
      setRemote([]);
      const t = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
  }, [open]);

  const choose = (it) => {
    if (!it) return;
    onClose();
    // let the modal begin closing, then run (nav) on the next tick
    setTimeout(() => it.run?.(), 0);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(items[active]); }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width={560}
      styles={{ body: { padding: 0 }, mask: { backdropFilter: 'blur(1px)' } }}
      style={{ top: 96 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 16px', borderBottom: '1px solid var(--fk-border-light)' }}>
        <Search size={16} color="var(--fk-text-muted)" />
        <input
          ref={inputRef}
          className="fk-cmdk-input"
          placeholder="Jump to…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>
      <div className="fk-cmdk-list">
        {items.length === 0 ? (
          <div className="fk-cmdk-empty">No matches for “{q}”</div>
        ) : items.map((it, i) => (
          <div
            key={it.key}
            className={`fk-cmdk-item ${i === active ? 'is-active' : ''}`}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(it)}
          >
            <span className="fk-cmdk-icon" style={{ display: 'flex' }}>
              {it.icon ? <it.icon size={15} /> : <ArrowRight size={15} />}
            </span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <span style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.label}</span>
              {it.sub && (
                <span style={{ display: 'block', fontSize: 11, color: 'var(--fk-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.sub}</span>
              )}
            </span>
            {it.hint && <span className="fk-cmdk-section">{it.hint}</span>}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderTop: '1px solid var(--fk-border-light)', fontSize: 11, color: 'var(--fk-text-muted)' }}>
        <CornerDownLeft size={12} /> to open · ↑↓ to move · esc to close
      </div>
    </Modal>
  );
}
