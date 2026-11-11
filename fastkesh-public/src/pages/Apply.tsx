import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/site';
import { ApplySteps, OnApproval } from '../components/applyArt';

const VOLUME_OPTIONS: Record<string, string> = {
  'Under $50k / month': '50000',
  '$50k – $250k / month': '250000',
  '$250k – $1M / month': '1000000',
  'Over $1M / month': '2000000',
};

const FIELD =
  'w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink ' +
  'placeholder:text-slate-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition';

export default function Apply() {
  const [form, setForm] = useState({
    businessName: '',
    email: '',
    website: '',
    category: '',
    volume: 'Under $50k / month',
    useCase: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
      const res = await fetch(`${base}/api/public/merchants/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: form.businessName,
          email: form.email,
          website: form.website || undefined,
          category: form.category,
          countryCode: 'BD',
          useCase: form.useCase || undefined,
          expectedMonthlyVolumeUsd: VOLUME_OPTIONS[form.volume],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'A network error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-wash min-h-screen">
      <div className="section grid gap-14 pt-36 pb-24 md:pt-40 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <Reveal>
          <span className="eyebrow">Apply</span>
          <h1 className="mt-4 text-3xl md:text-4xl leading-tight text-ink text-balance">
            Tell us about your business
          </h1>
          <p className="mt-4 leading-relaxed text-slate-600">
            Every application is read by the team. If it’s a fit, we verify your business, set your
            terms, and issue your keys.
          </p>

          <div className="mt-8">
            <ApplySteps />
          </div>

          <div className="mt-8">
            <OnApproval />
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <div className="rounded-2xl border border-line bg-white p-7 shadow-sm md:p-8">
            {success ? (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
                  <CheckCircle2 size={32} />
                </div>
                <h2 className="mt-5 text-xl font-bold text-ink">Application received</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Thanks — we review every application and will be in touch by email.
                </p>
                <button
                  onClick={() => {
                    setSuccess(false);
                    setForm({
                      businessName: '',
                      email: '',
                      website: '',
                      category: '',
                      volume: 'Under $50k / month',
                      useCase: '',
                    });
                  }}
                  className="mt-5 text-sm font-semibold text-primary hover:underline"
                >
                  Submit another
                </button>
              </div>
            ) : (
              <form className="space-y-5" onSubmit={submit}>
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500">Business name</label>
                  <input name="businessName" value={form.businessName} onChange={set} required className={FIELD} placeholder="Acme Ltd" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500">Work email</label>
                  <input type="email" name="email" value={form.email} onChange={set} required className={FIELD} placeholder="you@company.com" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500">Website</label>
                  <input type="url" name="website" value={form.website} onChange={set} className={FIELD} placeholder="https://company.com" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500">What does your business sell?</label>
                  <input name="category" value={form.category} onChange={set} required className={FIELD} placeholder="e.g. SaaS, digital goods, marketplace" />
                  <p className="text-[11px] text-slate-500">
                    We don’t onboard gambling, betting, adult content, unlicensed forex, crypto
                    exchanges, or unlicensed lending.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500">Expected monthly volume</label>
                  <select name="volume" value={form.volume} onChange={set} className={FIELD}>
                    {Object.keys(VOLUME_OPTIONS).map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500">What are you building? <span className="font-normal text-slate-500">(optional)</span></label>
                  <textarea name="useCase" value={form.useCase} onChange={set} rows={3} className={FIELD} placeholder="A sentence or two about how you'd use FastKesh." />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-3 disabled:opacity-70">
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <>Submit application <ArrowRight size={16} /></>}
                </button>
                <p className="text-center text-xs leading-relaxed text-slate-500">
                  By applying you agree to our{' '}
                  <Link to="/terms" className="font-semibold text-primary-dark hover:underline">Terms of Service</Link> and{' '}
                  <Link to="/privacy" className="font-semibold text-primary-dark hover:underline">Privacy Policy</Link>.
                </p>
              </form>
            )}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
