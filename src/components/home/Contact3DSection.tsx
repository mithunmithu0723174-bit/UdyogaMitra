'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowUpRight,
  CheckCircle2,
  Mail,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import LazyWebGLView from '@/components/three/LazyWebGLView';
import { useViewportCapability } from '@/components/three/useViewportCapability';
import { useLanguage } from '@/components/providers/LanguageProvider';

const ContactBackdropCanvas = dynamic(
  () => import('@/components/three/ContactBackdropCanvas'),
  { ssr: false }
);

export default function Contact3DSection() {
  const { language } = useLanguage();
  const isKn = language === 'kn';
  const { isMobile, prefersReduced } = useViewportCapability();

  const [form, setForm] = useState({
    name: '',
    phoneOrEmail: '',
    subject: 'Job & Skilling Support',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          ok: true,
          text:
            data.message ||
            'Inquiry submitted! Our UdyogaMitra coordinator will reach out soon.',
        });
        setForm({
          name: '',
          phoneOrEmail: '',
          subject: 'Job & Skilling Support',
          message: '',
        });
      } else {
        setFeedback({
          ok: false,
          text: data.error || 'Please check your entries and try again.',
        });
      }
    } catch {
      setFeedback({
        ok: false,
        text: 'Network issue sending inquiry. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="contact-3d"
      aria-labelledby="contact-3d-heading"
      className="relative overflow-hidden border-t border-white/10 bg-[#060916] py-16 text-white sm:py-24"
    >
      {/* Calm 3D Animated Indigo Wave Backdrop */}
      <div className="pointer-events-none absolute inset-0 opacity-85" aria-hidden="true">
        <LazyWebGLView
          className="h-full w-full"
          fallback={
            <div className="h-full w-full bg-gradient-to-br from-[#090F24] via-[#111B40] to-[#0A1026]" />
          }
        >
          <ContactBackdropCanvas isMobile={isMobile} prefersReduced={prefersReduced} />
        </LazyWebGLView>
      </div>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Support Overview */}
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#2AD1CA]/35 bg-[#138985]/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
              <MessageSquare className="h-3.5 w-3.5" />
              {isKn ? 'ನೇರ ಸಹಾಯ ಕೇಂದ್ರ' : 'Direct Support Desk'}
            </span>
            <h2
              id="contact-3d-heading"
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              {isKn
                ? 'ಸಂದೇಹವಿದೆಯೇ? ನೇರವಾಗಿ ಸಂಪರ್ಕಿಸಿ'
                : 'Need Help with Jobs, Schemes, or Business Setup?'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {isKn
                ? 'ನೋಂದಣಿ, ಕೌಶಲ್ಯ ತರಬೇತಿ ಅಥವಾ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಕುರಿತು ಪ್ರಶ್ನೆಗಳಿದ್ದರೆ ಸಂದೇಶ ಕಳುಹಿಸಿ.'
                : 'Send a quick message directly to our verified coordination desk — or visit our full grievance and helpline page.'}
            </p>

            <div className="mt-6 space-y-3">
              <div className="glass-indigo flex items-center gap-3.5 rounded-2xl p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#138985]/25 text-[#5EEAD4]">
                  <Phone className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-400">Toll-Free Assist (Demo)</p>
                  <p className="text-sm font-bold text-white">1800-425-JOBS (9 AM – 7 PM)</p>
                </div>
              </div>

              <div className="glass-indigo flex items-center gap-3.5 rounded-2xl p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E47B00]/20 text-[#FCD34D]">
                  <Mail className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-400">Coordinator Support</p>
                  <p className="text-sm font-bold text-white">support@udyogamitra.in</p>
                </div>
              </div>
            </div>

            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#5EEAD4] transition hover:text-white"
            >
              <span>Open dedicated support &amp; grievance page</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Right Glass Contact Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="glass-indigo space-y-4 rounded-3xl border border-white/18 p-6 shadow-[0_28px_60px_-20px_rgba(4,9,28,0.85)] sm:p-8"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-3d-name"
                    className="block text-xs font-bold text-slate-200"
                  >
                    {isKn ? 'ನಿಮ್ಮ ಹೆಸರು *' : 'Your Name *'}
                  </label>
                  <input
                    id="contact-3d-name"
                    required
                    minLength={2}
                    maxLength={100}
                    type="text"
                    placeholder="e.g., Ramesh Gowda"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-white/15 bg-[#090F26]/75 px-3.5 text-sm text-white placeholder:text-slate-400 focus:border-[#2AD1CA] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-3d-phone"
                    className="block text-xs font-bold text-slate-200"
                  >
                    {isKn ? 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಅಥವಾ ಇಮೇಲ್ *' : 'Mobile Number or Email *'}
                  </label>
                  <input
                    id="contact-3d-phone"
                    required
                    minLength={5}
                    maxLength={120}
                    type="text"
                    placeholder="+91 98XXXXXXXX or email"
                    value={form.phoneOrEmail}
                    onChange={(e) =>
                      setForm({ ...form, phoneOrEmail: e.target.value })
                    }
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-white/15 bg-[#090F26]/75 px-3.5 text-sm text-white placeholder:text-slate-400 focus:border-[#2AD1CA] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-3d-subject"
                  className="block text-xs font-bold text-slate-200"
                >
                  {isKn ? 'ವಿಷಯ' : 'Topic'}
                </label>
                <select
                  id="contact-3d-subject"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-white/15 bg-[#090F26]/90 px-3.5 text-sm text-white focus:border-[#2AD1CA] focus:outline-none"
                >
                  <option value="Job & Skilling Support">Job &amp; Skilling Support</option>
                  <option value="Government Schemes Eligibility">
                    Government Schemes Eligibility
                  </option>
                  <option value="Start a Business / Employer Verification">
                    Start a Business / Employer Verification
                  </option>
                  <option value="Report Fraud / Safety Issue">
                    Report Fraud / Safety Issue
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-3d-message"
                  className="block text-xs font-bold text-slate-200"
                >
                  {isKn ? 'ನಿಮ್ಮ ಸಂದೇಶ *' : 'How can we help you? *'}
                </label>
                <textarea
                  id="contact-3d-message"
                  required
                  minLength={5}
                  maxLength={1500}
                  rows={4}
                  placeholder={
                    isKn
                      ? 'ನಿಮ್ಮ ಜಿಲ್ಲೆ, ಕೌಶಲ್ಯ ಅಥವಾ ಉದ್ಯಮದ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ...'
                      : 'Tell us your district, trade, training interest, or enterprise question...'
                  }
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090F26]/75 p-3.5 text-sm text-white placeholder:text-slate-400 focus:border-[#2AD1CA] focus:outline-none"
                />
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
                    feedback.ok
                      ? 'border-[#2AD1CA]/45 bg-[#138985]/20 text-[#5EEAD4]'
                      : 'border-red-400/45 bg-red-500/15 text-red-200'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2AD1CA]" />
                  Private &amp; encrypted support intake
                </span>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#E47B00] to-[#F59E0B] px-6 py-2.5 text-sm font-extrabold text-[#0B1026] shadow-md transition hover:brightness-105 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  <span>{loading ? 'Sending...' : isKn ? 'ಸಂದೇಶ ಕಳುಹಿಸಿ' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
