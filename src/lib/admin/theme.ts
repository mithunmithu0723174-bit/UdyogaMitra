'use client';

import { useCallback, useSyncExternalStore } from 'react';

export type AdminThemeId = 'obsidian-emerald' | 'midnight-indigo' | 'warm-charcoal';

export interface AdminThemeOption {
  id: AdminThemeId;
  label: string;
  shortLabel: string;
  accentDot: string;
}

export const ADMIN_THEME_STORAGE_KEY = 'um_admin_theme';
const ADMIN_THEME_EVENT = 'um-admin-theme-change';

export const ADMIN_THEMES: readonly AdminThemeOption[] = [
  {
    id: 'obsidian-emerald',
    label: 'Obsidian Emerald',
    shortLabel: 'Emerald',
    accentDot: '#68DBA9',
  },
  {
    id: 'midnight-indigo',
    label: 'Midnight Indigo',
    shortLabel: 'Indigo',
    accentDot: '#57F1DB',
  },
  {
    id: 'warm-charcoal',
    label: 'Warm Charcoal',
    shortLabel: 'Charcoal',
    accentDot: '#FFC174',
  },
];

const VALID_THEME_IDS = new Set<string>(ADMIN_THEMES.map((t) => t.id));

function subscribeThemeStore(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ADMIN_THEME_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(ADMIN_THEME_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(ADMIN_THEME_EVENT, onStoreChange);
  };
}

function readStoredTheme(defaultTheme: AdminThemeId): AdminThemeId {
  if (typeof window === 'undefined') return defaultTheme;
  try {
    const saved = window.localStorage.getItem(ADMIN_THEME_STORAGE_KEY);
    if (saved && VALID_THEME_IDS.has(saved)) {
      return saved as AdminThemeId;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return defaultTheme;
}

export function useAdminTheme(defaultTheme: AdminThemeId = 'obsidian-emerald') {
  const adminTheme = useSyncExternalStore(
    subscribeThemeStore,
    () => readStoredTheme(defaultTheme),
    () => defaultTheme
  );

  const setAdminTheme = useCallback((next: AdminThemeId) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(ADMIN_THEME_STORAGE_KEY, next);
      window.dispatchEvent(new Event(ADMIN_THEME_EVENT));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  return { adminTheme, setAdminTheme };
}
