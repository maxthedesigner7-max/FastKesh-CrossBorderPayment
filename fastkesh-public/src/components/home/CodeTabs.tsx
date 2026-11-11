import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/* Create a payment — fields and response as in docs/merchant-api.md. */
const SNIPPETS: Record<string, string> = {
  cURL: `curl -X POST "$FASTKESH_URL/api/v1/payments" \\
  -H "Authorization: Bearer $FASTKESH_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "externalId": "order-10432",
    "amount": 25.00,
    "targetCurrency": "BDT",
    "redirectUrl": "https://shop.example/thanks"
  }'

# 201 Created
# { "paymentId": "6b1c…", "state": "ASSIGNED",
#   "localAmount": 2856.47, "paymentPageUrl": "…/pay/uXm…" }`,
  Node: `// Create a payment, then send the customer to its checkout page
const res = await fetch(\`\${process.env.FASTKESH_URL}/api/v1/payments\`, {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.FASTKESH_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    externalId: "order-10432",   // your id — retries are idempotent
    amount: 25.0,
    targetCurrency: "BDT",
  }),
});

const payment = await res.json();
redirect(payment.paymentPageUrl);  // shows ৳2,856.47 to the paisa`,
  Python: `# Create a payment, then send the customer to its checkout page
import os, requests

res = requests.post(
    f"{os.environ['FASTKESH_URL']}/api/v1/payments",
    headers={"Authorization": f"Bearer {os.environ['FASTKESH_KEY']}"},
    json={
        "externalId": "order-10432",  # your id — retries are idempotent
        "amount": 25.00,
        "targetCurrency": "BDT",
    },
)

payment = res.json()
redirect(payment["paymentPageUrl"])  # shows ৳2,856.47 to the paisa`,
};

const KEYWORDS = /\b(const|await|import|from|return|def|curl|async|new)\b/;

/* Minimal colouring: comments, strings, keywords. */
function Line({ text }: { text: string }) {
  const trimmed = text.trimStart();
  if (trimmed.startsWith('#') || trimmed.startsWith('//')) {
    return <span className="text-slate-500">{text}</span>;
  }
  const parts = text.split(/("[^"]*"|'[^']*'|`[^`]*`|\/\/.*$|#\s.*$)/);
  return (
    <>
      {parts.map((p, i) => {
        if (!p) return null;
        if (/^["'`]/.test(p)) return <span key={i} className="text-[#a3e635]">{p}</span>;
        if (/^(\/\/|#\s)/.test(p)) return <span key={i} className="text-slate-500">{p}</span>;
        return (
          <span key={i}>
            {p.split(KEYWORDS).map((w, j) =>
              KEYWORDS.test(w) && w.length > 1 ? (
                <span key={j} className="text-sky-300">{w}</span>
              ) : (
                <span key={j}>{w}</span>
              ),
            )}
          </span>
        );
      })}
    </>
  );
}

export default function CodeTabs() {
  const langs = Object.keys(SNIPPETS);
  const [lang, setLang] = useState(langs[0]);
  const [copied, setCopied] = useState(false);
  const code = SNIPPETS[lang];

  const copy = () => {
    navigator.clipboard?.writeText(code).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      },
      () => undefined,
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-950/20 bg-[#0c1f16] shadow-2xl shadow-emerald-950/25">
      <div className="flex items-center gap-1 border-b border-white/[0.06] bg-white/[0.02] px-3 pt-3">
        <span className="mr-3 flex gap-1.5 pb-3 pl-1" aria-hidden="true">
          <i className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
          <i className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
          <i className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
        </span>
        {langs.map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={`-mb-px border-b-2 px-3 pb-2.5 text-xs font-semibold transition-colors ${
              l === lang ? 'border-[#a3e635] text-white' : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            {l}
          </button>
        ))}
        <button
          onClick={copy}
          className="ml-auto mb-2 inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1 text-[11px] font-semibold text-slate-400 hover:text-white"
          aria-label="Copy code"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto bg-black/20 p-5 font-mono text-[12.5px] leading-relaxed text-slate-300">
        <code>
          {code.split('\n').map((l, i) => (
            <div key={i}>{l ? <Line text={l} /> : ' '}</div>
          ))}
        </code>
      </pre>
    </div>
  );
}
