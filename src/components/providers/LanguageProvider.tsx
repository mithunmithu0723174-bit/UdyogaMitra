'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { DICTIONARIES, type TranslationDictionary } from '@/lib/i18n/dictionaries';
import type { SupportedLanguage } from '@/types/domain';

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => undefined,
  t: DICTIONARIES.en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('udyogamitra_lang');
      if (saved === 'en' || saved === 'kn' || saved === 'hi') {
        queueMicrotask(() => setLanguageState(saved));
      }
    } catch {
      // Ignore storage read error
    }

    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem('udyogamitra_lang', lang);
      document.cookie = `um_lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore storage write error
    }
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: DICTIONARIES[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
