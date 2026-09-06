import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Apply = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    website: '',
    expectedVolume: 'Less than $50k'
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
      const response = await fetch(`${baseUrl}/api/public/merchants/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit application');
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'A network error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-32 pb-24 min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="max-w-5xl w-full mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
        
        {/* Onboarding Info */}
        <div>
          <h1 className="text-4xl md:text-5xl font-black mb-6 text-slate-900 leading-tight">
            Start processing with <span className="text-primary">FastKesh</span>
          </h1>
          <p className="text-slate-500 mb-10 text-lg leading-relaxed">
            Join thousands of global merchants who trust FastKesh to scale their payment infrastructure.
          </p>
          
          <ul className="space-y-6 mb-12">
             {[
               'Quick approval within 24 hours',
               'Dedicated onboarding specialist',
               'Access to sandbox environment instantly'
             ].map((feature, i) => (
               <li key={i} className="flex items-center gap-4 text-slate-700 font-bold">
                 <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                   <CheckCircle2 size={16} />
                 </div>
                 {feature}
               </li>
             ))}
          </ul>

          <div className="flex items-center gap-3 text-sm font-bold text-slate-400 uppercase tracking-widest">
             <ShieldCheck size={18} /> Bank-level security & encryption
          </div>
        </div>

        {/* Form UI */}
        <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-slate-100 relative overflow-hidden">
           <AnimatePresence mode="wait">
             {success ? (
               <motion.div 
                 key="success"
                 initial={{ opacity: 0, scale: 0.9 }}
                 animate={{ opacity: 1, scale: 1 }}
                 className="text-center py-12"
               >
                 <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                   <CheckCircle2 size={48} />
                 </div>
                 <h3 className="text-3xl font-black mb-4 text-slate-900">Application Received</h3>
                 <p className="text-slate-500 text-lg leading-relaxed mb-8">
                   Thank you for applying to FastKesh! Our onboarding team is reviewing your details and will be in touch within 24 hours.
                 </p>
                 <button 
                    onClick={() => { setSuccess(false); setFormData({ firstName: '', lastName: '', email: '', website: '', expectedVolume: 'Less than $50k' }); }}
                    className="text-primary font-bold hover:underline"
                 >
                   Submit another application
                 </button>
               </motion.div>
             ) : (
               <motion.div
                 key="form"
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0 }}
               >
                 <h3 className="text-2xl font-black mb-8 text-slate-900">Tell us about your business</h3>
                 
                 {error && (
                   <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-bold border border-red-100">
                     {error}
                   </div>
                 )}

                 <form className="space-y-6" onSubmit={handleSubmit}>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">First Name</label>
                        <input 
                          type="text" 
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleChange}
                          required
                          className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all" 
                          placeholder="John" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">Last Name</label>
                        <input 
                          type="text" 
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleChange}
                          required
                          className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all" 
                          placeholder="Doe" 
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Work Email</label>
                      <input 
                        type="email" 
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all" 
                        placeholder="john@company.com" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Company Website</label>
                      <input 
                        type="url" 
                        name="website"
                        value={formData.website}
                        onChange={handleChange}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all" 
                        placeholder="https://company.com" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Expected Monthly Volume</label>
                      <select 
                        name="expectedVolume"
                        value={formData.expectedVolume}
                        onChange={handleChange}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-slate-700"
                      >
                         <option>Less than $50k</option>
                         <option>$50k - $250k</option>
                         <option>$250k - $1M</option>
                         <option>More than $1M</option>
                      </select>
                    </div>
                    
                    <button 
                      type="submit" 
                      disabled={loading}
                      className="w-full btn-primary py-4 mt-8 flex justify-center items-center gap-2 text-lg disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                       {loading ? <Loader2 size={20} className="animate-spin" /> : <>Submit Application <ArrowRight size={20} /></>}
                    </button>
                 </form>
               </motion.div>
             )}
           </AnimatePresence>
        </div>

      </div>
    </div>
  );
};

export default Apply;
