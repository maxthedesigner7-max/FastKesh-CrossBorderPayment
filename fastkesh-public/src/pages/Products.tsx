import React from 'react';
import { CreditCard, RefreshCw, Landmark, ArrowRight, CheckCircle2, Server, ShieldCheck, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

const Products = () => {
  return (
    <div className="pt-32 pb-24 min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-24">
          <h1 className="text-5xl md:text-6xl font-black mb-6 text-slate-900">
            A Complete <span className="text-primary">Payment Ecosystem</span>
          </h1>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg leading-relaxed">
            FastKesh provides everything you need to accept payments, send payouts, and manage your business banking across emerging markets.
          </p>
        </div>

        <div className="space-y-32">
          {/* Payment Gateway */}
          <section className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-8">
                <CreditCard size={32} />
              </div>
              <h2 className="text-4xl font-black mb-6 text-slate-900">Payment Gateway</h2>
              <p className="text-slate-600 mb-8 text-lg leading-relaxed">
                Accept local cards, digital wallets, and bank transfers with a single API. Our intelligent routing engine automatically directs transactions to the highest-performing acquirers in real-time.
              </p>
              <ul className="space-y-4 mb-10">
                {['Dynamic 3D Secure 2.0', '100+ local payment methods', 'Smart retry logic for failed payments', 'Real-time currency conversion (DCC)'].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 font-bold text-slate-700">
                    <CheckCircle2 className="text-primary" size={20} /> {feature}
                  </li>
                ))}
              </ul>
              <button className="btn-primary flex items-center gap-2">View API Docs <ArrowRight size={16} /></button>
            </div>
            <div className="bg-white p-8 rounded-[3rem] shadow-2xl border border-slate-100">
               <div className="space-y-6">
                 {['bKash (Bangladesh)', 'Nagad (Bangladesh)', 'Rocket (Bangladesh)', 'Bank Transfer'].map((method, i) => (
                   <motion.div 
                     key={i}
                     initial={{ opacity: 0, x: 20 }}
                     whileInView={{ opacity: 1, x: 0 }}
                     transition={{ delay: i * 0.1 }}
                     className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100"
                   >
                     <span className="font-bold text-slate-900">{method}</span>
                     <div className="flex gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                     </div>
                   </motion.div>
                 ))}
               </div>
            </div>
          </section>

          {/* Payouts */}
          <section className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="order-2 lg:order-1 bg-slate-900 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-[80px]" />
               <h3 className="text-white font-black text-xl mb-8 relative z-10">Batch Processing</h3>
               <div className="space-y-4 relative z-10">
                 {[
                   { to: 'Vendor A', amount: '$4,250.00', status: 'Settled' },
                   { to: 'Affiliate Batch', amount: '$12,890.50', status: 'Processing' },
                   { to: 'Refund Pool', amount: '$450.00', status: 'Settled' }
                 ].map((tx, i) => (
                   <div key={i} className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/5">
                     <div>
                       <div className="text-white font-bold">{tx.to}</div>
                       <div className="text-slate-400 text-sm">{tx.status}</div>
                     </div>
                     <div className="text-primary font-black">{tx.amount}</div>
                   </div>
                 ))}
               </div>
            </div>
            <div className="order-1 lg:order-2">
              <div className="w-16 h-16 bg-blue-500/10 text-blue-600 rounded-2xl flex items-center justify-center mb-8">
                <RefreshCw size={32} />
              </div>
              <h2 className="text-4xl font-black mb-6 text-slate-900">Global Payouts</h2>
              <p className="text-slate-600 mb-8 text-lg leading-relaxed">
                Move money efficiently across borders. Automate vendor settlements, manage affiliate payouts, and disburse funds to bank accounts or wallets in over 80 currencies.
              </p>
              <ul className="space-y-4">
                {['T+0 Instant settlements for approved partners', 'Automated split payments', 'Batch payout API', 'Built-in compliance checks'].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 font-bold text-slate-700">
                    <CheckCircle2 className="text-blue-600" size={20} /> {feature}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Business Banking */}
          <section className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center mb-8">
                <Landmark size={32} />
              </div>
              <h2 className="text-4xl font-black mb-6 text-slate-900">Business Banking</h2>
              <p className="text-slate-600 mb-8 text-lg leading-relaxed">
                Open dedicated corporate accounts to hold funds, manage operational expenses, and issue corporate cards to your team directly from the FastKesh dashboard.
              </p>
              <ul className="space-y-4">
                {['Multi-currency IBANs', 'Virtual and physical corporate cards', 'Expense management integration', 'Yield-bearing treasury options'].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 font-bold text-slate-700">
                    <CheckCircle2 className="text-slate-900" size={20} /> {feature}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-gradient-to-br from-slate-100 to-slate-200 p-10 rounded-[3rem] shadow-inner relative">
               <div className="w-full h-48 bg-slate-900 rounded-2xl p-6 relative overflow-hidden shadow-2xl transform rotate-3 hover:rotate-0 transition-transform">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
                  <div className="flex justify-between items-start text-white relative z-10">
                     <span className="font-black text-xl tracking-wider">FASTKESH</span>
                     <Zap className="text-primary" size={24} />
                  </div>
                  <div className="mt-8 relative z-10">
                     <div className="text-white/50 text-xs font-bold uppercase tracking-widest mb-1">Corporate Balance</div>
                     <div className="text-3xl font-black text-white">$248,500.00</div>
                  </div>
               </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Products;
