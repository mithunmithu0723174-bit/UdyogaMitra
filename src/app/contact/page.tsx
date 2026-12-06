'use client';

import React, { useState } from 'react';
import { Mail, MessageSquare, Phone } from 'lucide-react';
import { Card, PrimaryButton } from '@/components/ui/Primitives';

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
    if (res.ok) setForm({ name: '', phoneOrEmail: '', subject: 'Support & Grievance', message: '' });
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="font-heading text-3xl font-extrabold text-[#0F2928]">Contact &amp; Support</h1>
      <p className="mt-2 text-sm text-[#526A68]">
        Need help registering, verifying an employer account, or reporting an urgent safety issue? Reach out below.
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-12">
        <form onSubmit={handleSubmit} className="md:col-span-7">
          <Card className="space-y-4 p-6">
            <div>
              <label className="block text-xs font-bold text-[#0F2928]">Your Name *</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F2928]">
                Mobile Number or Email *
              </label>
              <input
                required
                type="text"
                value={form.phoneOrEmail}
                onChange={(e) => setForm({ ...form, phoneOrEmail: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F2928]">Topic</label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              >
                <option>Support & Grievance</option>
                <option>Employer Verification Help</option>
                <option>Report Fraud / Safety Issue</option>
                <option>Technical Feedback</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F2928]">Message *</label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 p-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
            {feedback && (
              <div className="rounded-xl border border-[#138985]/30 bg-[#138985]/10 p-3 text-xs font-semibold text-[#0D4946]">
                {feedback}
              </div>
            )}
            <PrimaryButton type="submit" disabled={loading} className="w-full">
              {loading ? 'Sending...' : 'Send Message'}
            </PrimaryButton>
          </Card>
        </form>

        <div className="space-y-4 md:col-span-5">
          <Card className="p-5">
            <h2 className="font-heading flex items-center gap-2 text-base font-bold text-[#0F2928]">
              <Phone className="h-4 w-4 text-[#138985]" /> Support Channels
            </h2>
            <p className="mt-2 text-sm text-[#526A68]">
              Languages supported: English, ಕನ್ನಡ, हिन्दी
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#0D4946]">
              <Mail className="h-4 w-4 text-[#E47B00]" /> support@udyogamitra.in
            </p>
            <p className="mt-2 flex items-center gap-2 text-xs text-[#526A68]">
              <MessageSquare className="h-4 w-4 text-[#138985]" /> You can also ask the AI Assistant floating at the bottom-right anytime.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
