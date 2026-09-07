import { useState } from 'react';
import type { ReactNode } from 'react';

/*
 * Renders /public/logos/<slug>.png when present, otherwise a fallback node.
 * Lets the whole site upgrade to real brand marks the moment the files land.
 */
export default function BrandMark({
  slug,
  name,
  className = 'h-7 w-auto',
  fallback,
}: {
  slug: string;
  name: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <>
        {fallback ?? (
          <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-500">
            {name}
          </span>
        )}
      </>
    );
  }
  return (
    <img
      src={`/logos/${slug}.png`}
      alt={name}
      loading="lazy"
      onError={() => setBroken(true)}
      className={className}
    />
  );
}
