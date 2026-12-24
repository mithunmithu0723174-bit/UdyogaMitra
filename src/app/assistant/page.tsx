'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bot, Mic, Send, ShieldCheck } from 'lucide-react';
import { AccentButton, Badge, Card } from '@/components/ui/Primitives';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { SupportedLanguage } from '@/types/domain';

interface AssistantMsg {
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

export default function AssistantPage() {
  const { language, setLanguage, t } = useLanguage();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AssistantMsg[]>([
    {
      role: 'assistant',
      content:
        'Welcome to the UdyogaMitra Assistant! Ask me to find nearby daily-wage jobs, explain job safety rules, improve your worker profile, or draft a clear job description in English, ಕನ್ನಡ, or हिन्दी.',
    },
  ]);

  const send = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;
    const next = [...messages, { role: 'user' as const, content }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          language,
          history: next.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'Unable to generate response right now.',
          referencedJobs: data.referencedJobs ?? [],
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
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    rec.onresult = (e) => {
      const txt = e.results?.[0]?.[0]?.transcript;
      if (txt) setInput(txt);
    };
    rec.start();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Card className="overflow-hidden border-[#D8E5E2] shadow-[0_24px_60px_-24px_rgba(6,78,70,0.28)]">
        <div className="bg-hero-mesh flex flex-wrap items-center justify-between gap-3 px-6 py-5 text-white">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/20 backdrop-blur-md">
              <Bot className="h-6 w-6 text-[#FDBA74]" />
            </span>
            <div>
              <h1 className="font-display text-xl font-extrabold">{t.chatbot.title}</h1>
              <p className="text-xs text-emerald-100/80">{t.chatbot.subtitle}</p>
            </div>
          </div>
          <select
            aria-label="Assistant Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="rounded-xl border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md"
          >
            <option value="en" className="text-[#0B2421]">English</option>
            <option value="kn" className="text-[#0B2421]">ಕನ್ನಡ</option>
            <option value="hi" className="text-[#0B2421]">हिन्दी</option>
          </select>
        </div>

        <div className="flex items-center gap-2 border-b border-[#10B981]/20 bg-[#ECFDF5] px-5 py-2.5 text-xs font-bold text-[#065F46]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#059669]" />
          <span>{t.chatbot.disclaimer}</span>
        </div>

        <div className="h-[440px] space-y-4 overflow-y-auto bg-[#F4F8F7]/70 p-5">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                  m.role === 'user'
                    ? 'bg-[#0D4946] text-white'
                    : 'border border-[#E5DFD1] bg-white text-[#0F2928]'
                }`}
              >
                {m.content}
              </div>
              {m.referencedJobs && m.referencedJobs.length > 0 && (
                <div className="mt-2 grid w-full max-w-[85%] gap-2 sm:grid-cols-2">
                  {m.referencedJobs.map((j) => (
                    <Link
                      key={j.id}
                      href={`/jobs/${j.id}`}
                      className="rounded-xl border border-[#E5DFD1] bg-white p-3 text-xs transition hover:border-[#138985] hover:bg-[#FAF7F0]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0D4946]">{j.title}</span>
                        {j.verifiedEmployer && <Badge variant="teal">Verified</Badge>}
                      </div>
                      <p className="mt-1 text-[#526A68]">
                        {j.location} • {j.wage}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && <LogoLoader variant="inline" label="Thinking..." />}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[#E5DFD1] bg-[#FAF7F0]/50 px-5 py-2.5">
          {[
            'Find painting or construction jobs',
            'How do I build a strong worker profile?',
            'Workplace safety guidelines',
            'Help me write a job description for 4 helpers',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void send(prompt)}
              className="rounded-full border border-[#E5DFD1] bg-white px-3 py-1 text-xs font-semibold text-[#0D4946] transition hover:border-[#138985] hover:bg-[#FAF7F0]"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex items-center gap-2 border-t border-[#E5DFD1] bg-white p-4"
        >
          <button
            type="button"
            onClick={handleVoice}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] text-[#0D4946] transition hover:border-[#138985]"
            title="Speak"
          >
            <Mic className="h-5 w-5" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.chatbot.placeholder}
            className="min-h-11 flex-1 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-4 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
          />
          <AccentButton type="submit" disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" /> {t.chatbot.send}
          </AccentButton>
        </form>
      </Card>
    </div>
  );
}
