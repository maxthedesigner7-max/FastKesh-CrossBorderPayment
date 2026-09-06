import { Link } from 'react-router-dom';
import { Code2, Terminal, Book, ChevronRight, Zap, ArrowRight } from 'lucide-react';

const docLinks = [
  {
    title: 'Quickstart',
    desc: 'Create your first payment and follow it to settlement.',
    icon: Zap,
    to: '/docs/merchant-api#quickstart',
  },
  {
    title: 'API Reference',
    desc: 'Every endpoint, field, and error for the payment and settlement API.',
    icon: Terminal,
    to: '/docs/merchant-api',
  },
  {
    title: 'Webhooks',
    desc: 'Verify signatures and handle payment and payout events reliably.',
    icon: Code2,
    to: '/docs/merchant-api#webhooks',
  },
  {
    title: 'Platform Overview',
    desc: 'How the atomic swap, FX, confirmation rails and settlement fit together.',
    icon: Book,
    to: '/docs/platform-overview',
  },
];

const Developers = () => {
  return (
    <div className="pt-32 pb-24 min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-black mb-6 text-slate-900">
            Built by Developers, <br />
            <span className="text-primary">for Developers.</span>
          </h1>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg leading-relaxed">
            Accept payments from Bangladesh with one REST integration and settle in USD. Clean
            endpoints, signed webhooks, and an idempotent API.
          </p>
          <Link
            to="/docs"
            className="btn-primary !px-8 mt-8 inline-flex items-center justify-center group"
          >
            Read the docs
            <ArrowRight
              size={18}
              className="ml-2 group-hover:translate-x-1 transition-transform"
            />
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-16 items-start mb-24">
          {/* Docs Links */}
          <div className="space-y-6">
            <h2 className="text-3xl font-black mb-8">Explore Documentation</h2>
            {docLinks.map((doc) => (
              <Link
                key={doc.title}
                to={doc.to}
                className="p-6 bg-slate-50 rounded-3xl border border-slate-100 hover:border-primary/50 transition-colors group flex items-start gap-4"
              >
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-slate-700 group-hover:text-primary transition-colors">
                  <doc.icon size={24} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 mb-1 flex items-center gap-2">
                    {doc.title}
                    <ChevronRight
                      size={16}
                      className="text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                    />
                  </h3>
                  <p className="text-slate-500 text-sm">{doc.desc}</p>
                </div>
              </Link>
            ))}
          </div>

          {/* Code Snippet */}
          <div className="bg-[#0D1117] rounded-[2rem] p-6 shadow-2xl relative">
            <div className="flex items-center gap-2 mb-6 px-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <div className="text-slate-400 text-xs font-bold font-mono ml-4">create_payment.sh</div>
            </div>
            <pre className="font-mono text-sm leading-relaxed overflow-x-auto text-slate-300 px-2 pb-4">
              <span className="text-slate-500"># Create a payment — returns a hosted checkout URL</span>
              {'\n'}
              <span className="text-yellow-200">curl</span> -X POST
              https://api.fastkesh.com/api/v1/payments \{'\n'}
              {'  '}-H <span className="text-green-400">"Authorization: Bearer sk_live_..."</span> \
              {'\n'}
              {'  '}-H <span className="text-green-400">"Content-Type: application/json"</span> \{'\n'}
              {'  '}-d <span className="text-green-400">'{'{'}</span>
              {'\n'}
              {'    '}<span className="text-blue-400">"externalId"</span>:{' '}
              <span className="text-green-400">"order-10432"</span>,{'\n'}
              {'    '}<span className="text-blue-400">"amount"</span>:{' '}
              <span className="text-orange-400">25.00</span>,{'\n'}
              {'    '}<span className="text-blue-400">"targetCurrency"</span>:{' '}
              <span className="text-green-400">"BDT"</span>
              {'\n'}
              {'  '}<span className="text-green-400">{'}'}'</span>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Developers;
