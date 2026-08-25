import React from 'react';
import { Globe, MapPin, Building2, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

const MarketCoverage = () => {
  return (
    <div className="pt-32 pb-24 min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-24">
          <h1 className="text-5xl md:text-6xl font-black mb-6 text-slate-900">
            Global Reach, <span className="text-primary">Local Expertise</span>
          </h1>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg leading-relaxed">
            Expand into emerging markets seamlessly. FastKesh provides direct connectivity to the most popular local payment methods across the globe.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 mb-24">
          {/* Region Cards */}
          {[
            { region: 'Bangladesh', methods: ['bKash', 'Nagad', 'Rocket'], active: true },
          ].map((area, i) => (
            <motion.div 
              key={area.region}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white p-8 rounded-[2rem] shadow-lg border border-slate-100"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                  <MapPin size={20} />
                </div>
                <h3 className="text-xl font-black text-slate-900">{area.region}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {area.methods.map(method => (
                  <span key={method} className="px-3 py-1 bg-slate-50 text-slate-600 font-bold text-xs rounded-full border border-slate-100">
                    {method}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Global Network Stats */}
        <div className="bg-slate-900 rounded-[3rem] p-12 lg:p-20 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-[100px]" />
          <div className="relative z-10 grid md:grid-cols-3 gap-12 text-center md:text-left">
            <div>
              <div className="text-6xl font-black text-primary mb-4">1</div>
              <h4 className="text-xl font-bold mb-2">Dedicated Market</h4>
              <p className="text-slate-400">Deep integration and expertise in Bangladesh.</p>
            </div>
            <div>
              <div className="text-6xl font-black text-primary mb-4">80+</div>
              <h4 className="text-xl font-bold mb-2">Settlement Currencies</h4>
              <p className="text-slate-400">Hold balances and settle in your preferred currency.</p>
            </div>
            <div>
              <div className="text-6xl font-black text-primary mb-4">500+</div>
              <h4 className="text-xl font-bold mb-2">Local Methods</h4>
              <p className="text-slate-400">From bank transfers to mobile money wallets.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default MarketCoverage;
