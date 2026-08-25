import React from 'react';
import { Code2, Terminal, Book, ChevronRight, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

const Developers = () => {
  return (
    <div className="pt-32 pb-24 min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-24">
          <h1 className="text-5xl md:text-6xl font-black mb-6 text-slate-900">
            Built by Developers, <br/><span className="text-primary">for Developers.</span>
          </h1>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg leading-relaxed">
            Integrate global payments into your application in minutes with our clean, thoroughly documented REST APIs and robust SDKs.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-16 items-start mb-24">
          {/* Docs Links */}
          <div className="space-y-6">
            <h2 className="text-3xl font-black mb-8">Explore Documentation</h2>
            {[
              { title: 'Quickstart Guide', desc: 'Get your first transaction running in under 5 minutes.', icon: Zap },
              { title: 'API Reference', desc: 'Comprehensive list of endpoints, parameters, and responses.', icon: Terminal },
              { title: 'Webhooks', desc: 'Listen to real-time events for successful payments and payouts.', icon: Code2 },
              { title: 'SDKs & Libraries', desc: 'Official clients for Node.js, Python, Java, Go, and PHP.', icon: Book }
            ].map(doc => (
              <div key={doc.title} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 hover:border-primary/50 transition-colors cursor-pointer group flex items-start gap-4">
                 <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-slate-700 group-hover:text-primary transition-colors">
                    <doc.icon size={24} />
                 </div>
                 <div>
                    <h3 className="font-black text-slate-900 mb-1 flex items-center gap-2">
                       {doc.title} <ChevronRight size={16} className="text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="text-slate-500 text-sm">{doc.desc}</p>
                 </div>
              </div>
            ))}
          </div>

          {/* Code Snippet */}
          <div className="bg-[#0D1117] rounded-[2rem] p-6 shadow-2xl relative">
             <div className="flex items-center gap-2 mb-6 px-2">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <div className="text-slate-400 text-xs font-bold font-mono ml-4">create_payment.js</div>
             </div>
             <pre className="font-mono text-sm leading-relaxed overflow-x-auto text-slate-300 px-2 pb-4">
<span className="text-purple-400">const</span> fastkesh = <span className="text-blue-400">require</span>(<span className="text-green-400">'fastkesh-node'</span>)(<span className="text-green-400">'sk_test_...'</span>);

<span className="text-purple-400">async function</span> <span className="text-yellow-200">createPayment</span>() {'{'}
  <span className="text-purple-400">const</span> payment = <span className="text-purple-400">await</span> fastkesh.payments.<span className="text-yellow-200">create</span>({'{'}
    amount: <span className="text-orange-400">2450</span>,
    currency: <span className="text-green-400">'USD'</span>,
    payment_method: <span className="text-green-400">'card'</span>,
    customer: {'{'}
      email: <span className="text-green-400">'john@example.com'</span>,
      name: <span className="text-green-400">'John Doe'</span>
    {'}'}
  {'}'});

  <span className="text-blue-400">console</span>.<span className="text-yellow-200">log</span>(payment.client_secret);
{'}'}
             </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Developers;
