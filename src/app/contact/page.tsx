'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Mail, MessageSquare, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge, Card, PrimaryButton } from '@/components/ui/Primitives';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    phoneOrEmail: '',
    subject: 'Support & Grievance',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setFeedback(data.message || data.error || 'Submitted.');
    if (res.ok) {
      setForm({ name: '', phoneOrEmail: '', subject: 'Support & Grievance', message: '' });
    }
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-8 text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.5)] sm:p-10">
        <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative">
          <Badge variant="glass">24/7 Grievance &amp; Onboarding Help</Badge>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Contact &amp; Support
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-emerald-100/80 sm:text-base">
            Need help registering, verifying an employer document, or reporting an urgent safety issue? Our team responds across English, Kannada &amp; Hindi.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-12">
        <form onSubmit={handleSubmit} className="md:col-span-7">
          <Card className="space-y-4 p-7">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#064E46]">
                Your Name *
              </label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#D8E5E2] bg-[#F4F8F7] px-4 text-sm text-[#0B2421] focus:border-[#0D9488] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#064E46]">
                Mobile Number or Email *
              </label>
              <input
                required
                type="text"
                value={form.phoneOrEmail}
                onChange={(e) => setForm({ ...form, phoneOrEmail: e.target.value })}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#D8E5E2] bg-[#F4F8F7] px-4 text-sm text-[#0B2421] focus:border-[#0D9488] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#064E46]">
                Topic
              </label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#D8E5E2] bg-[#F4F8F7] px-4 text-sm font-semibold text-[#0B2421] focus:border-[#0D9488] focus:bg-white focus:outline-none"
              >
                <option>Support &amp; Grievance</option>
                <option>Employer Verification Help</option>
                <option>Report Fraud / Safety Issue</option>
                <option>Technical Feedback</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#064E46]">
                Message *
              </label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="mt-1.5 w-full rounded-2xl border border-[#D8E5E2] bg-[#F4F8F7] p-4 text-sm text-[#0B2421] focus:border-[#0D9488] focus:bg-white focus:outline-none"
              />
            </div>
            {feedback && (
              <div className="rounded-2xl border border-[#10B981]/30 bg-[#ECFDF5] p-3.5 text-xs font-bold text-[#065F46]">
                {feedback}
              </div>
            )}
            <PrimaryButton type="submit" disabled={loading} className="w-full py-3.5">
              {loading ? 'Sending...' : 'Send Message'}
            </PrimaryButton>
          </Card>
        </form>

        <div className="space-y-4 md:col-span-5">
          <Card className="p-6">
            <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-[#064E46]">
              <Phone className="h-5 w-5 text-[#0D9488]" /> Support Channels
            </h2>
            <p className="mt-3 text-sm text-[#46635F]">
              Languages supported: <strong className="text-[#064E46]">English, ಕನ್ನಡ, हिन्दी</strong>
            </p>
            <p className="mt-3 flex items-center gap-2 text-sm font-bold text-[#064E46]">
              <Mail className="h-4 w-4 text-[#F97316]" /> support@udyogamitra.in
            </p>
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-[#46635F]">
              <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
              You can also get instant help from our AI Assistant anytime.
            </p>
            <Link
              href="/assistant"
              className="mt-5 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#ECFDF5] px-4 py-2 text-xs font-extrabold text-[#065F46] transition hover:bg-[#064E46] hover:text-white"
            >
              <Sparkles className="h-4 w-4 text-[#F97316]" />
              Open AI Assistant
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>

          <Card className="border-[#10B981]/25 bg-[#ECFDF5]/60 p-6">
            <p className="flex items-center gap-2 font-display text-sm font-extrabold text-[#064E46]">
              <ShieldCheck className="h-5 w-5 text-[#059669]" />
              Zero Commission Guarantee
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#46635F]">
              Report any recruiter or account requesting advance payment, deposits, or OTP codes immediately.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
