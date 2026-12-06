'use client';

import React, { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function VoiceSearchButton({
  onTranscript,
  className = '',
}: {
  onTranscript: (text: string) => void;
  className?: string;
}) {
  const { language, t } = useLanguage();
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  const startVoice = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };

    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setUnsupported(true);
      setTimeout(() => setUnsupported(false), 3000);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang =
      language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript;
      if (text) onTranscript(text);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        onClick={startVoice}
        title={t.hero.voiceSearchBtn}
        aria-label={t.hero.voiceSearchBtn}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
          listening
            ? 'border-[#E47B00] bg-[#FFF5E8] text-[#E47B00] animate-pulse'
            : 'border-[#E5DFD1] bg-white text-[#0F2928] hover:border-[#138985]/50 hover:bg-[#FAF7F0]'
        } ${className}`}
      >
        {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-[#E47B00]" />}
        <span className="hidden sm:inline">
          {listening ? 'Listening...' : t.hero.voiceSearchBtn}
        </span>
      </button>
      {unsupported && (
        <span className="absolute -bottom-8 left-0 z-20 whitespace-nowrap rounded-lg bg-[#0D4946] px-2.5 py-1 text-[11px] text-white shadow-md">
          Voice input requires Chrome / Edge / Android browser
        </span>
      )}
    </div>
  );
}
