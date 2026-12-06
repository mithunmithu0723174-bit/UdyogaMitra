'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bot, Mic, Send, ShieldCheck, Sparkles, X } from 'lucide-react';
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
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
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

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.chatbot.buttonLabel}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full bg-[#10243A] px-5 py-3.5 text-sm font-bold text-white shadow-xl ring-4 ring-white/80 transition hover:scale-[1.03] hover:bg-[#0B1B2C]"
        >
          <Sparkles className="h-4 w-4 text-[#10B981]" />
          <span>{t.chatbot.buttonLabel}</span>
        </button>
      )}

      {open && (
        <aside
          aria-label="UdyogaMitra Assistant"
          className="fixed bottom-4 right-4 z-50 flex h-[540px] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#10243A] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Bot className="h-5 w-5 text-[#10B981]" />
              </div>
              <div>
                <h3 className="text-sm font-bold">{t.chatbot.title}</h3>
                <p className="text-[11px] text-slate-300">{t.chatbot.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Chat Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="rounded-lg bg-white/10 px-2 py-1 text-xs font-semibold text-white focus:outline-none"
              >
                <option value="en" className="text-[#172B3A]">EN</option>
                <option value="kn" className="text-[#172B3A]">KN</option>
                <option value="hi" className="text-[#172B3A]">HI</option>
              </select>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
                aria-label="Close Assistant"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Grounding Disclaimer */}
          <div className="flex items-center gap-1.5 border-b border-emerald-200/70 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-medium text-[#059669]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>{t.chatbot.disclaimer}</span>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC]/50 p-4 text-sm">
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
                      ? 'bg-[#10243A] text-white'
                      : 'border border-slate-200/90 bg-white text-[#172B3A] shadow-2xs'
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
                        className="block rounded-xl border border-slate-200 bg-white p-2.5 text-xs shadow-2xs transition hover:border-[#10B981]"
                      >
                        <p className="font-bold text-[#10243A]">{job.title}</p>
                        <p className="text-[#64748B]">
                          {job.location} • <span className="font-semibold text-[#059669]">{job.wage}</span>
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs font-medium text-[#64748B]">Checking verified listings...</div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
            {[
              'Construction jobs near Bengaluru',
              'Worker profile tips',
              'Employment safety tips',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                className="shrink-0 rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#172B3A] transition hover:border-[#10B981] hover:text-[#059669]"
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
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <button
              type="button"
              onClick={handleVoice}
              title="Voice input"
              className={`rounded-xl border p-2.5 transition ${
                listening
                  ? 'border-red-300 bg-red-50 text-[#EF4444]'
                  : 'border-slate-200 bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#10243A]'
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chatbot.placeholder}
              className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#172B3A] placeholder:text-[#64748B] focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#059669] text-white transition hover:bg-[#047857] disabled:opacity-50"
              aria-label={t.chatbot.send}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
