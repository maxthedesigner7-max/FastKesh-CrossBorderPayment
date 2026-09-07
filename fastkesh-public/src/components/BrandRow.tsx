import { useState } from 'react';

/*
 * Rails & networks strip. Renders a PNG from /public/logos/<slug>.png when it
 * exists, and falls back to a text pill until the asset is dropped in.
 * Drop files at fastkesh-public/public/logos/{bkash,nagad,rocket,usdt,tron}.png
 */
const BRANDS = [
  { slug: 'bkash', name: 'bKash' },
  { slug: 'nagad', name: 'Nagad' },
  { slug: 'rocket', name: 'Rocket' },
  { slug: 'usdt', name: 'USDT' },
  { slug: 'tron', name: 'TRON' },
];

function Brand({ slug, name }: { slug: string; name: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <span className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-bold text-slate-500">
        {name}
      </span>
    );
  }
  return (
    <img
      src={`/logos/${slug}.png`}
      alt={name}
      loading="lazy"
      onError={() => setBroken(true)}
      className="h-7 w-auto opacity-60 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0 md:h-8"
    />
  );
}

export default function BrandRow() {
  return (
    <div className="border-y border-slate-100 bg-white py-8">
      <div className="section">
        <p className="text-center text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
          The rails and networks FastKesh runs on
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
          {BRANDS.map((b) => (
            <Brand key={b.slug} {...b} />
          ))}
        </div>
      </div>
    </div>
  );
}
