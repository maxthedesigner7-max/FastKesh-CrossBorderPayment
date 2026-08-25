import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

export interface FeaturePageProps {
  title: string;
  subtitle: string;
  description: string;
  icon: React.ElementType;
  benefits: { title: string; desc: string }[];
  useCases: string[];
}

const FeaturePageTemplate: React.FC<{ data: FeaturePageProps }> = ({ data }) => {
  const Icon = data.icon;

  return (
    <div className="pt-32 pb-24 min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-6">
        
        {/* Hero Section */}
        <div className="text-center mb-24 max-w-4xl mx-auto">
          <div className="w-20 h-20 bg-primary/10 text-primary rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-inner border border-primary/20">
             <Icon size={40} />
          </div>
          <h1 className="text-5xl md:text-6xl font-black mb-6 text-slate-900 leading-tight">
            {data.title} <br/><span className="text-primary">{data.subtitle}</span>
          </h1>
          <p className="text-slate-500 text-xl leading-relaxed mb-10">
            {data.description}
          </p>
          <div className="flex justify-center gap-4">
             <Link to="/apply" className="btn-primary !px-8 !py-3 text-lg flex items-center gap-2">
                Get Started <ArrowRight size={20} />
             </Link>
             <Link to="/developers" className="btn-outline !px-8 !py-3 text-lg">
                View API Docs
             </Link>
          </div>
        </div>

        {/* Benefits Grid */}
        <div className="mb-32">
           <div className="text-center mb-16">
              <h2 className="text-3xl font-black text-slate-900">Core Benefits</h2>
           </div>
           <div className="grid md:grid-cols-3 gap-8">
              {data.benefits.map((benefit, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100 hover:border-primary/50 transition-colors"
                >
                   <div className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center mb-6">
                      <CheckCircle2 size={24} />
                   </div>
                   <h3 className="text-xl font-black text-slate-900 mb-4">{benefit.title}</h3>
                   <p className="text-slate-500 leading-relaxed">{benefit.desc}</p>
                </motion.div>
              ))}
           </div>
        </div>

        {/* Use Cases List */}
        <div className="bg-slate-900 rounded-[3rem] p-12 lg:p-20 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-[100px]" />
          <div className="relative z-10 grid lg:grid-cols-2 gap-16 items-center">
             <div>
                <h2 className="text-4xl font-black mb-6">Designed for scale.</h2>
                <p className="text-slate-400 text-lg mb-8 leading-relaxed">
                   Whether you are a startup or an enterprise, this solution adapts to your workflow.
                </p>
                <ul className="space-y-4">
                   {data.useCases.map((useCase, i) => (
                     <li key={i} className="flex items-center gap-4 text-white font-bold">
                       <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center">
                         <CheckCircle2 size={16} />
                       </div>
                       {useCase}
                     </li>
                   ))}
                </ul>
             </div>
             <div className="bg-white/5 border border-white/10 p-10 rounded-[2rem] backdrop-blur-sm">
                <h3 className="text-2xl font-black mb-4">Ready to integrate?</h3>
                <p className="text-slate-400 mb-8">Join thousands of businesses already using FastKesh.</p>
                <Link to="/apply" className="w-full btn-primary py-4 flex justify-center items-center gap-2 text-lg">
                   Create an Account <ArrowRight size={20} />
                </Link>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default FeaturePageTemplate;
