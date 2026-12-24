'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bot, Mic, Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { SupportedLanguage } from '@/types/domain';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  referencedJobs?: Array<{
    id: string;
    title: string;
    location: string;
    wage: string;
    verifiedEmployer: boolean;
    isDemo: boolean;
  }>;
}

export function FloatingAssistant() {
  const { language, setLanguage, t } = useLanguage();
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith('/admin');
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const prefersReduced = useReducedMotion();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Namaskara! I am the UdyogaMitra Assistant. Ask me in English, ಕನ್ನಡ, or हिन्दी about nearby jobs, daily wages, worker profile tips, or workplace safety.',
    },
  ]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, content }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          language,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'Sorry, I could not understand that. Please try again.',
          referencedJobs: data.referencedJobs ?? [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Network error. Please check your internet connection and try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    setListening(true);
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript;
      if (spoken) setInput(spoken);
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const hideFloatingAssistant =
    pathname.startsWith('/assistant') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password');

  if (hideFloatingAssistant) {
    return null;
  }

  return (
    <>
      {!open && (
        <motion.button
          type="button"
          onClick={() => setOpen(true)}
          whileHover={prefersReduced ? undefined : { scale: 1.04 }}
          whileTap={prefersReduced ? undefined : { scale: 0.97 }}
          aria-label={t.chatbot.buttonLabel}
          className={`fixed right-4 z-50 flex items-center gap-2 rounded-full bg-[#0D4946] px-3.5 py-3 text-xs font-bold text-white shadow-xl ring-4 ring-[#FAF7F0] transition hover:bg-[#093533] sm:gap-2.5 sm:px-5 sm:py-3.5 sm:text-sm lg:bottom-5 lg:right-5 ${
            isAdminRoute ? 'bottom-5' : 'bottom-20'
          }`}
        >
          <Sparkles className="h-4 w-4 text-[#E47B00]" />
          <span className="sm:hidden">AI</span>
          <span className="hidden sm:inline">{t.chatbot.buttonLabel}</span>
        </motion.button>
      )}

      <AnimatePresence>
        {open && (
          <motion.aside
            initial={prefersReduced ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            aria-label="UdyogaMitra Assistant"
            className={`fixed right-4 z-50 flex h-[540px] max-h-[calc(100dvh-6rem)] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-[#E5DFD1] bg-white shadow-2xl lg:bottom-4 ${
              isAdminRoute ? 'bottom-4' : 'bottom-20'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-[#0D4946] px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/20">
                  <Bot className="h-5 w-5 text-[#E47B00]" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold">{t.chatbot.title}</h3>
                  <p className="text-[11px] text-teal-100/80">{t.chatbot.subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Chat Language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                  className="rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold text-white focus:outline-none"
                >
                  <option value="en" className="text-[#0F2928]">EN</option>
                  <option value="kn" className="text-[#0F2928]">KN</option>
                  <option value="hi" className="text-[#0F2928]">HI</option>
                </select>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-teal-100 transition hover:bg-white/15 hover:text-white"
                  aria-label="Close Assistant"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Grounding Disclaimer */}
            <div className="flex items-center gap-1.5 border-b border-[#138985]/20 bg-[#138985]/10 px-3 py-1.5 text-[11px] font-medium text-[#0D4946]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#138985]" />
              <span>{t.chatbot.disclaimer}</span>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F0]/60 p-4 text-sm">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#0D4946] text-white'
                        : 'border border-[#E5DFD1] bg-white text-[#0F2928] shadow-2xs'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.referencedJobs && msg.referencedJobs.length > 0 && (
                    <div className="mt-2 w-full max-w-[90%] space-y-1.5">
                      {msg.referencedJobs.map((job) => (
                        <Link
                          key={job.id}
                          href={`/jobs/${job.id}`}
                          className="block rounded-xl border border-[#E5DFD1] bg-white p-2.5 text-xs shadow-2xs transition hover:border-[#138985]"
                        >
                          <p className="font-bold text-[#0D4946]">{job.title}</p>
                          <p className="text-[#526A68]">
                            {job.location} • <span className="font-semibold text-[#E47B00]">{job.wage}</span>
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="pt-1">
                  <LogoLoader variant="inline" label="Checking live listings..." />
                </div>
              )}
            </div>

            {/* Quick prompts */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-[#E5DFD1] bg-white px-3 py-2">
              {[
                'Construction jobs near Bengaluru',
                'Worker profile tips',
                'Employment safety tips',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="shrink-0 rounded-full border border-[#E5DFD1] bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-[#0F2928] transition hover:border-[#138985] hover:text-[#0D4946]"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex items-center gap-2 border-t border-[#E5DFD1] bg-white p-3"
            >
              <button
                type="button"
                onClick={handleVoice}
                title="Voice input"
                className={`rounded-xl border p-2.5 transition ${
                  listening
                    ? 'border-[#E47B00] bg-[#FFF5E8] text-[#E47B00]'
                    : 'border-[#E5DFD1] bg-white text-[#526A68] hover:bg-[#FAF7F0] hover:text-[#0D4946]'
                }`}
              >
                <Mic className="h-4 w-4" />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.chatbot.placeholder}
                className="flex-1 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 py-2 text-sm text-[#0F2928] placeholder:text-[#526A68] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E47B00] text-white transition hover:bg-[#C96A00] disabled:opacity-50"
                aria-label={t.chatbot.send}
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
