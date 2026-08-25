import React from 'react';
import { 
  Globe, ShieldCheck, Zap, ArrowRight, Layers, 
  Code2, Users, CheckCircle2, ChevronRight, Menu, X,
  Smartphone, Building2, Wallet, CreditCard, Landmark, History as HistoryIcon,
  TrendingUp, Lock, RefreshCw, Sparkles,
  PieChart, Activity, Database, Eye
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import logoImage from './assets/official_logo.png';
import featureMobile from './assets/feature_mobile.png';
import featureLaptop from './assets/feature_laptop.png';
import securityDashboard from './assets/security_dashboard.png';

// Pages
import Products from './pages/Products';
import Pricing from './pages/Pricing';
import MarketCoverage from './pages/MarketCoverage';
import Developers from './pages/Developers';
import Apply from './pages/Apply';
import DynamicFeaturePage from './pages/DynamicFeaturePage';

const Logo = () => (
  <Link to="/" className="flex items-center gap-2 group cursor-pointer">
    <img src={logoImage} alt="FastKesh" className="h-14 w-auto object-contain" />
  </Link>
);

const Navbar = () => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'py-4' : 'py-6'}`}>
      <div className={`max-w-7xl mx-auto px-6 py-3 flex items-center justify-between transition-all duration-300 ${scrolled ? 'bg-white/80 backdrop-blur-lg border border-slate-200/50 rounded-full shadow-lg shadow-slate-200/20 mx-6' : ''}`}>
        <Logo />
        
        <div className="hidden lg:flex items-center gap-10">
          {['Products', 'Pricing', 'Market Coverage', 'Developers'].map((item) => (
            <Link key={item} to={`/${item.toLowerCase().replace(' ', '')}`} className="text-sm font-bold text-slate-700 hover:text-primary transition-colors">
              {item}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <Link to="/apply" className="btn-primary !px-6 !py-2.5 text-sm inline-block">Start Accepting</Link>
          <button className="lg:hidden text-slate-900" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </nav>
  );
};

const Hero = () => {
  const [activeTab, setActiveTab] = React.useState('accept');

  return (
    <section className="relative pt-52 pb-32 px-6 bg-mesh overflow-hidden">
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <div className="badge-new">
              <span className="flex h-2 w-2 rounded-full bg-primary animate-ping" />
              Empowering 50,000+ Businesses Globally
            </div>
            <h1 className="text-6xl md:text-7xl font-black mb-8 leading-[1.1] text-slate-900">
              Payments <br/>Infrastructure for <span className="text-primary">Global Scale.</span>
            </h1>
            <p className="text-xl text-slate-600 mb-12 leading-relaxed max-w-xl">
              From accepting local payments to automated vendor payouts, FastKesh is the only platform you need to conquer emerging markets.
            </p>
            
            <div className="flex gap-2 p-1 bg-slate-100 rounded-full w-fit mb-12 overflow-x-auto no-scrollbar">
               {[
                 { id: 'accept', label: 'Accept Payments' },
                 { id: 'payout', label: 'Make Payouts' },
                 { id: 'banking', label: 'Business Banking' }
               ].map(tab => (
                 <button 
                   key={tab.id}
                   onClick={() => setActiveTab(tab.id)}
                   className={`px-6 py-2 rounded-full text-xs font-bold transition-all ${activeTab === tab.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-500 hover:text-slate-900'}`}
                 >
                   {tab.label}
                 </button>
               ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/apply" className="btn-primary group !px-10 inline-flex items-center justify-center">
                Start Accepting <ArrowRight size={20} className="ml-2 group-hover:translate-x-1 transition-transform" />
              </Link>
              <button className="btn-outline">Contact Sales</button>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="relative">
             <div className="card-premium !p-6 bg-white shadow-2xl relative overflow-hidden">
                <div className="flex items-center justify-between mb-10">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white"><Activity size={20} /></div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900">Live Volume</h4>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Global Network</p>
                      </div>
                   </div>
                   <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-bold">
                      <TrendingUp size={14} /> +24.8%
                   </div>
                </div>

                <div className="space-y-6">
                   <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 rounded-2xl">
                         <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Total Collected</p>
                         <h3 className="text-xl font-black text-slate-900">$1,248,390.42</h3>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                         <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Success Rate</p>
                         <h3 className="text-xl font-black text-slate-900 text-primary">99.98%</h3>
                      </div>
                   </div>
                   
                   <div className="h-40 w-full flex items-end gap-1.5 pt-4 border-t border-slate-100">
                      {[60, 40, 80, 50, 90, 70, 85, 45, 95, 65, 80, 55].map((h, i) => (
                        <motion.div 
                          key={i} 
                          initial={{ height: 0 }}
                          animate={{ height: `${h}%` }}
                          className="flex-1 bg-primary/20 rounded-t-sm relative group"
                        >
                           <div className="absolute inset-0 bg-primary opacity-0 group-hover:opacity-100 transition-opacity rounded-t-sm" />
                        </motion.div>
                      ))}
                   </div>
                </div>
             </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

const ProductSuite = () => (
  <section id="features" className="py-32 bg-white overflow-hidden">
    <div className="max-w-7xl mx-auto px-6">
      <div className="text-center mb-24">
        <h2 className="text-5xl font-black mb-6">Advanced Payments <span className="text-primary">Simplified.</span></h2>
        <p className="text-slate-500 max-w-2xl mx-auto text-lg">
          We combine cutting-edge technology with emerging market expertise to deliver a seamless payment experience for you and your customers.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-24 items-center mb-40">
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="relative"
        >
          <div className="relative z-10 rounded-[3rem] overflow-hidden shadow-2xl border-[12px] border-slate-100">
            <img src={featureMobile} alt="Mobile Checkout" className="w-full h-auto" />
          </div>
          <motion.div 
            animate={{ y: [0, -20, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="absolute -top-10 -right-10 bg-white p-6 rounded-3xl shadow-xl border border-slate-100 z-20 hidden md:block"
          >
             <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary"><Sparkles size={24} /></div>
                <div>
                  <h4 className="font-black text-slate-900">Conversion Boost</h4>
                  <p className="text-xs text-slate-500">+12% on Checkout</p>
                </div>
             </div>
             <div className="space-y-2">
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                   <div className="h-full w-full bg-primary animate-pulse" />
                </div>
             </div>
          </motion.div>
        </motion.div>

        <div className="space-y-12">
          {[
            { 
              title: 'One-Click Local Checkout', 
              desc: 'Our intelligent routing automatically detects the best local payment method for your user, reducing friction and increasing success rates by up to 20%.',
              icon: Zap,
              points: ['Automatic method detection', 'Local currency pricing', 'Real-time FX conversion']
            },
            { 
              title: 'Automated Vendor Settlements', 
              desc: 'Managing multiple vendors? Our system automates payouts, handles splits, and ensures everyone gets paid on time, every time.',
              icon: RefreshCw,
              points: ['T+0 Settlement options', 'Split payment support', 'Global bank connectivity']
            }
          ].map((f, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.2 }}
              viewport={{ once: true }}
            >
              <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center mb-6 shadow-xl shadow-slate-200"><f.icon size={28} /></div>
              <h3 className="text-3xl font-black mb-4 text-slate-900">{f.title}</h3>
              <p className="text-slate-500 mb-8 leading-relaxed text-lg">{f.desc}</p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 {f.points.map(p => (
                   <li key={p} className="flex items-center gap-3 text-sm font-bold text-slate-700">
                      <div className="w-5 h-5 bg-primary/10 text-primary rounded-full flex items-center justify-center"><CheckCircle2 size={12} /></div>
                      {p}
                   </li>
                 ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-24 items-center">
        <div className="order-2 lg:order-1 space-y-12">
           <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
           >
              <div className="w-16 h-16 bg-primary text-white rounded-2xl flex items-center justify-center mb-6 shadow-xl shadow-primary/20"><PieChart size={28} /></div>
              <h3 className="text-3xl font-black mb-4 text-slate-900">Unified Merchant Dashboard</h3>
              <p className="text-slate-500 mb-8 leading-relaxed text-lg">
                 Gain deep insights into your business performance with our world-class analytics suite. Monitor transactions, manage refunds, and track payouts in real-time.
              </p>
              <div className="flex gap-4">
                 <button className="btn-primary">Explore Dashboard</button>
                 <button className="btn-outline">View Sample Reports</button>
              </div>
           </motion.div>
           <div className="grid grid-cols-2 gap-8">
              {[
                { label: 'Uptime', value: '99.99%', sub: 'Global Reliability' },
                { label: 'Markets', value: '100+', sub: 'Active Corridors' }
              ].map(stat => (
                <div key={stat.label} className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                   <h4 className="text-3xl font-black text-slate-900 mb-1">{stat.value}</h4>
                   <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{stat.label}: {stat.sub}</p>
                </div>
              ))}
           </div>
        </div>
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="order-1 lg:order-2"
        >
          <div className="relative rounded-[3rem] overflow-hidden shadow-2xl border-[12px] border-slate-100">
            <img src={featureLaptop} alt="Merchant Dashboard" className="w-full h-auto" />
          </div>
        </motion.div>
      </div>
    </div>
  </section>
);

const SecuritySection = () => {
  const { scrollYProgress } = useScroll();
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -100]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, 100]);

  return (
    <section className="bg-white py-40 relative overflow-hidden">
      {/* Background animated elements */}
      <motion.div style={{ y: y1 }} className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <motion.div style={{ y: y2 }} className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-24 items-center mb-32">
          <motion.div
             initial={{ opacity: 0, scale: 0.9 }}
             whileInView={{ opacity: 1, scale: 1 }}
             viewport={{ once: true }}
          >
             <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-primary/10 border border-primary/20 text-sm font-bold text-primary uppercase tracking-widest mb-8">
                <ShieldCheck size={18} /> Enterprise-Grade Security
             </div>
             <h2 className="text-5xl font-black mb-6 text-slate-900">
                Bank-level protection for every <span className="text-primary">transaction.</span>
             </h2>
             <p className="text-slate-500 max-w-xl text-lg leading-relaxed mb-12">
                We leverage advanced encryption, real-time ML-based fraud detection, and multi-layered compliance systems to keep your business safe.
             </p>

             <div className="space-y-8">
               {[
                 { 
                   icon: Lock, 
                   title: 'End-to-End Encryption', 
                   desc: 'Every piece of data is protected by AES-256 encryption at rest and TLS 1.3 in transit.',
                 },
                 { 
                   icon: Eye, 
                   title: 'Fraud Guard AI', 
                   desc: 'Our proprietary ML models analyze 500+ data points per second to identify and block fraudulent behavior.',
                 },
                 { 
                   icon: Database, 
                   title: 'Data Sovereignty', 
                   desc: 'We strictly adhere to local data protection laws (GDPR, CCPA) ensuring user privacy is never compromised.',
                 }
               ].map((item, i) => (
                 <motion.div 
                   key={i}
                   initial={{ opacity: 0, y: 20 }}
                   whileInView={{ opacity: 1, y: 0 }}
                   transition={{ delay: i * 0.1 }}
                   viewport={{ once: true }}
                   className="flex gap-6 items-start"
                 >
                    <div className="w-14 h-14 shrink-0 bg-primary/10 text-primary rounded-2xl flex items-center justify-center shadow-inner mt-1"><item.icon size={28} /></div>
                    <div>
                      <h4 className="text-xl font-black text-slate-900 mb-2">{item.title}</h4>
                      <p className="text-slate-500 leading-relaxed">{item.desc}</p>
                    </div>
                 </motion.div>
               ))}
             </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="relative rounded-[3rem] overflow-hidden shadow-2xl border-[12px] border-slate-100">
              <img src={securityDashboard} alt="Security Dashboard Mockup" className="w-full h-auto" />
            </div>
          </motion.div>
        </div>

        <div className="grid md:grid-cols-4 gap-8 pt-16 border-t border-slate-100">
           {[
             { label: 'PCI DSS', status: 'Level 1 Certified' },
             { label: 'ISO 27001', status: 'Global Standard' },
             { label: 'GDPR', status: 'Fully Compliant' },
             { label: 'SOC 2', status: 'Type II Audited' }
           ].map((badge, i) => (
             <motion.div 
                key={badge.label}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ delay: 0.5 + (i * 0.1) }}
                viewport={{ once: true }}
                className="flex flex-col items-center gap-4"
             >
                <div className="w-20 h-20 bg-white border border-slate-100 rounded-3xl p-5 flex items-center justify-center shadow-xl">
                   {badge.label === 'PCI DSS' ? <ShieldCheck className="text-slate-900" size={32} /> : 
                    badge.label === 'ISO 27001' ? <Lock className="text-slate-900" size={32} /> :
                    badge.label === 'GDPR' ? <Users className="text-slate-900" size={32} /> :
                    <Activity className="text-slate-900" size={32} />}
                </div>
                <div>
                   <h5 className="font-black text-slate-900 text-sm">{badge.label}</h5>
                   <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">{badge.status}</p>
                </div>
             </motion.div>
           ))}
        </div>
      </div>
      

    </section>
  );
};

const Footer = () => (
  <footer className="bg-white pt-32 pb-12">
    <div className="max-w-7xl mx-auto px-6">
       <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-12 mb-32">
          <div className="col-span-2">
             <Logo />
             <p className="mt-8 text-slate-500 max-w-sm leading-relaxed text-sm">
                FastKesh is the primary choice for businesses looking to scale their payment infrastructure across emerging markets with reliability and speed.
             </p>
             <div className="mt-8 flex gap-4">
                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary transition-colors cursor-pointer"><Globe size={16} /></div>
                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary transition-colors cursor-pointer"><Activity size={16} /></div>
                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary transition-colors cursor-pointer"><Database size={16} /></div>
             </div>
          </div>
          {[
            { title: 'Accept Payments', links: [
                { name: 'Payment Gateway', path: '/f/payment-gateway' },
                { name: 'Payment Links', path: '/f/payment-links' },
                { name: 'QR Codes', path: '/f/qr-codes' },
                { name: 'Subscriptions', path: '/f/subscriptions' },
                { name: 'Smart Collect', path: '/f/smart-collect' }
              ]
            },
            { title: 'Make Payouts', links: [
                { name: 'Vendor Payments', path: '/f/vendor-payments' },
                { name: 'Payout Links', path: '/f/payout-links' },
                { name: 'Cashfree', path: '/f/cashfree' },
                { name: 'Bank Transfers', path: '/f/bank-transfers' }
              ]
            },
            { title: 'Banking', links: [
                { name: 'Current Account', path: '/f/current-account' },
                { name: 'Corporate Cards', path: '/f/corporate-cards' },
                { name: 'Tax Payments', path: '/f/tax-payments' },
                { name: 'Payroll', path: '/f/payroll' }
              ]
            },
            { title: 'Resources', links: [
                { name: 'API Docs', path: '/developers' },
                { name: 'Support', path: '/f/support' },
                { name: 'Legal', path: '/f/legal' },
                { name: 'Careers', path: '/f/careers' },
                { name: 'Security', path: '/#security' }
              ]
            }
          ].map(g => (
            <div key={g.title} className="col-span-1">
               <h4 className="font-black text-slate-900 mb-6 text-xs uppercase tracking-widest">{g.title}</h4>
               <ul className="space-y-4">
                  {g.links.map(l => (
                    <li key={l.name}><Link to={l.path} className="text-sm font-bold text-slate-500 hover:text-primary transition-colors">{l.name}</Link></li>
                  ))}
               </ul>
            </div>
          ))}
       </div>
       <div className="pt-12 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex gap-8 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
             <a href="#" className="hover:text-slate-900">Privacy Policy</a>
             <a href="#" className="hover:text-slate-900">Terms of Use</a>
             <a href="#" className="hover:text-slate-900">Cookie Policy</a>
          </div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
             © {new Date().getFullYear()} FastKesh Global Limited. RBI Authorized Payment Aggregator.
          </p>
       </div>
    </div>
  </footer>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const Layout = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen flex flex-col">
    <ScrollToTop />
    <Navbar />
    <main className="flex-grow">{children}</main>
    <Footer />
  </div>
);

const Home = () => (
  <>
    <Hero />
    <ProductSuite />
    <SecuritySection />
  </>
);

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/marketcoverage" element={<MarketCoverage />} />
          <Route path="/developers" element={<Developers />} />
          <Route path="/apply" element={<Apply />} />
          <Route path="/f/:featureId" element={<DynamicFeaturePage />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
