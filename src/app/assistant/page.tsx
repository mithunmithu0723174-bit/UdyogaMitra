'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bot, Mic, Send, ShieldCheck } from 'lucide-react';
import { AccentButton, Badge, Card } from '@/components/ui/Primitives';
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
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0F3D7A] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <Bot className="h-7 w-7 text-emerald-300" />
            <div>
              <h1 className="text-xl font-extrabold">{t.chatbot.title}</h1>
              <p className="text-xs text-blue-100">{t.chatbot.subtitle}</p>
            </div>
          </div>
          <select
            aria-label="Assistant Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white"
          >
            <option value="en" className="text-slate-900">English</option>
            <option value="kn" className="text-slate-900">ಕನ್ನಡ</option>
            <option value="hi" className="text-slate-900">हिन्दी</option>
          </select>
        </div>

        <div className="flex items-center gap-2 border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-semibold text-emerald-900">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{t.chatbot.disclaimer}</span>
        </div>

        <div className="h-[440px] space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#0F3D7A] text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-900'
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
                      className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs hover:bg-blue-100"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F3D7A]">{j.title}</span>
                        {j.verifiedEmployer && <Badge variant="green">Verified</Badge>}
                      </div>
                      <p className="mt-1 text-slate-600">
                        {j.location} • {j.wage}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && <p className="text-xs font-semibold text-slate-500">Thinking...</p>}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-2.5">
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
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-blue-50"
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
          className="flex items-center gap-2 border-t border-slate-200 p-4"
        >
          <button
            type="button"
            onClick={handleVoice}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
            title="Speak"
          >
            <Mic className="h-5 w-5" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.chatbot.placeholder}
            className="min-h-11 flex-1 rounded-xl border border-slate-300 px-4 text-sm"
          />
          <AccentButton type="submit" disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" /> {t.chatbot.send}
          </AccentButton>
        </form>
      </Card>
    </div>
  );
}
