import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

const Pricing = () => {
  return (
    <div className="pt-32 pb-24 min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-24">
          <h1 className="text-5xl md:text-6xl font-black mb-6 text-slate-900">
            Transparent Pricing for <span className="text-primary">Scale</span>
          </h1>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg leading-relaxed">
            No hidden fees. No setup costs. Pay only for successful transactions with our straightforward pricing model.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto mb-24">
          {/* Pay As You Go */}
          <div className="p-10 rounded-[3rem] border-2 border-slate-100 hover:border-primary/50 transition-colors bg-white shadow-xl">
            <h3 className="text-2xl font-black text-slate-900 mb-2">Standard Gateway</h3>
            <p className="text-slate-500 mb-8">Perfect for growing businesses.</p>
            <div className="mb-8">
               <span className="text-5xl font-black text-slate-900">2.9%</span>
               <span className="text-xl text-slate-500 font-bold"> + 30¢</span>
               <p className="text-sm text-slate-400 mt-2">per successful card charge</p>
            </div>
            <ul className="space-y-4 mb-10">
               {['100+ Local Payment Methods', 'Advanced Fraud AI', 'Standard T+2 Settlement', '24/7 Email Support'].map(feature => (
                 <li key={feature} className="flex items-center gap-3 font-bold text-slate-700">
                   <CheckCircle2 className="text-primary" size={20} /> {feature}
                 </li>
               ))}
            </ul>
            <button className="btn-primary w-full">Start Processing</button>
          </div>

          {/* Enterprise */}
          <div className="p-10 rounded-[3rem] bg-slate-900 text-white shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-[80px]" />
            <h3 className="text-2xl font-black text-white mb-2 relative z-10">Custom Enterprise</h3>
            <p className="text-slate-400 mb-8 relative z-10">For large volume and custom routing.</p>
            <div className="mb-8 relative z-10">
               <span className="text-5xl font-black text-white">Custom</span>
               <p className="text-sm text-slate-400 mt-2">Volume discounts applied</p>
            </div>
            <ul className="space-y-4 mb-10 relative z-10">
               {['Custom Pricing & Routing', 'T+0 Instant Settlement', 'Dedicated Account Manager', 'Custom Integration Engineering'].map(feature => (
                 <li key={feature} className="flex items-center gap-3 font-bold text-white">
                   <CheckCircle2 className="text-primary" size={20} /> {feature}
                 </li>
               ))}
            </ul>
            <button className="w-full py-3 px-8 rounded-full font-bold transition-all bg-white text-slate-900 hover:bg-slate-100 relative z-10">Contact Sales</button>
          </div>
        </div>

        {/* Feature Comparison */}
        <div className="max-w-4xl mx-auto">
          <h3 className="text-3xl font-black text-center mb-12">Compare Plans</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b-2 border-slate-900">
                  <th className="pb-4 font-black text-slate-900">Feature</th>
                  <th className="pb-4 font-black text-slate-900 text-center">Standard</th>
                  <th className="pb-4 font-black text-slate-900 text-center">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { name: 'Payment Gateway API', std: true, ent: true },
                  { name: 'Dashboard Analytics', std: true, ent: true },
                  { name: 'Automated Payouts', std: true, ent: true },
                  { name: 'Multi-Currency Settlement', std: false, ent: true },
                  { name: 'Dedicated Slack Channel', std: false, ent: true },
                ].map((row, i) => (
                  <tr key={i}>
                    <td className="py-4 font-bold text-slate-700">{row.name}</td>
                    <td className="py-4 text-center">
                      {row.std ? <CheckCircle2 className="mx-auto text-primary" size={20} /> : <XCircle className="mx-auto text-slate-300" size={20} />}
                    </td>
                    <td className="py-4 text-center">
                      {row.ent ? <CheckCircle2 className="mx-auto text-primary" size={20} /> : <XCircle className="mx-auto text-slate-300" size={20} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
