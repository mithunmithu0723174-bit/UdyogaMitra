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
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full bg-[#0F3D7A] px-5 py-3.5 text-sm font-bold text-white shadow-xl ring-4 ring-blue-100 transition hover:scale-105 hover:bg-[#0A2D5C]"
        >
          <Sparkles className="h-5 w-5 text-emerald-400" />
          <span>{t.chatbot.buttonLabel}</span>
        </button>
      )}

      {open && (
        <aside
          aria-label="UdyogaMitra Assistant"
          className="fixed bottom-4 right-4 z-50 flex h-[540px] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#0F3D7A] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                <Bot className="h-5 w-5 text-emerald-300" />
              </div>
              <div>
                <h3 className="text-sm font-bold">{t.chatbot.title}</h3>
                <p className="text-[11px] text-blue-100">{t.chatbot.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Chat Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold text-white focus:outline-none"
              >
                <option value="en" className="text-slate-900">EN</option>
                <option value="kn" className="text-slate-900">KN</option>
                <option value="hi" className="text-slate-900">HI</option>
              </select>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-blue-100 hover:bg-white/15 hover:text-white"
                aria-label="Close Assistant"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Grounding Disclaimer */}
          <div className="flex items-center gap-1.5 border-b border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>{t.chatbot.disclaimer}</span>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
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
                      ? 'bg-[#0F3D7A] text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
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
                        className="block rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-xs hover:bg-blue-100"
                      >
                        <p className="font-bold text-[#0F3D7A]">{job.title}</p>
                        <p className="text-slate-600">
                          {job.location} • {job.wage}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs font-medium text-slate-500">Thinking...</div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-3 py-2">
            {[
              'Construction jobs near Bengaluru',
              'Worker profile tips',
              'Employment safety tips',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0F3D7A]"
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
            className="flex items-center gap-2 border-t border-slate-200 p-3"
          >
            <button
              type="button"
              onClick={handleVoice}
              title="Voice input"
              className={`rounded-xl border p-2.5 ${
                listening
                  ? 'border-rose-300 bg-rose-50 text-rose-600'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chatbot.placeholder}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0F3D7A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white hover:bg-[#166534] disabled:opacity-50"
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
