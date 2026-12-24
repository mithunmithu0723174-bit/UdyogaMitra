'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { App as CapacitorApp } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { RefreshCw, WifiOff } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  clearPersistedSessionTokens,
  isNativeApp,
  openExternalUrl,
  readPersistedSessionTokens,
  savePersistedSessionTokens,
} from '@/lib/capacitor/native-bridge';

export function CapacitorAppBridge() {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const lastBackPressRef = useRef(0);

  const [isOffline, setIsOffline] = useState(false);
  const [backHintVisible, setBackHintVisible] = useState(false);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  // 1. Native StatusBar + SplashScreen lifecycle
  useEffect(() => {
    if (!isNativeApp()) return;
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    void StatusBar.setBackgroundColor({ color: '#0D4946' }).catch(() => undefined);
    void SplashScreen.hide().catch(() => undefined);
  }, []);

  // 2. Network / "No Internet" detection (works on both native & mobile web)
  useEffect(() => {
    let active = true;

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    const initNetTimer = window.setTimeout(() => {
      if (active && typeof navigator !== 'undefined' && navigator.onLine === false) {
        setIsOffline(true);
      }
    }, 0);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let netListener: { remove: () => Promise<void> } | null = null;
    if (isNativeApp()) {
      Network.getStatus()
        .then((status) => {
          if (active) setIsOffline(!status.connected);
        })
        .catch(() => undefined);

      Network.addListener('networkStatusChange', (status) => {
        if (active) setIsOffline(!status.connected);
      })
        .then((handle) => {
          netListener = handle;
        })
        .catch(() => undefined);
    }

    return () => {
      active = false;
      window.clearTimeout(initNetTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (netListener) {
        void netListener.remove().catch(() => undefined);
      }
    };
  }, []);

  // 3. Keep Supabase session active across app restarts via Capacitor Preferences
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isNativeApp()) return undefined;

    const restoreSessionIfNeeded = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.access_token && session.refresh_token) {
        await savePersistedSessionTokens(session.access_token, session.refresh_token);
        return;
      }

      const stored = await readPersistedSessionTokens();
      if (stored) {
        const restored = await supabase.auth.setSession({
          access_token: stored.accessToken,
          refresh_token: stored.refreshToken,
        });
        if (restored.data.session) {
          router.refresh();
        } else {
          await clearPersistedSessionTokens();
        }
      }
    };

    void restoreSessionIfNeeded();

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        void clearPersistedSessionTokens();
      } else if (session.access_token && session.refresh_token) {
        void savePersistedSessionTokens(session.access_token, session.refresh_token);
      }
    });

    let appStateHandle: { remove: () => Promise<void> } | null = null;
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        void restoreSessionIfNeeded();
      }
    })
      .then((h) => {
        appStateHandle = h;
      })
      .catch(() => undefined);

    return () => {
      authSub.subscription.unsubscribe();
      if (appStateHandle) {
        void appStateHandle.remove().catch(() => undefined);
      }
    };
  }, [router]);

  // 4. Hardware Android Back Button handling + External Link / Deep Link routing
  useEffect(() => {
    if (!isNativeApp()) return undefined;

    let backHandle: { remove: () => Promise<void> } | null = null;
    let urlHandle: { remove: () => Promise<void> } | null = null;

    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      // Close open modal, drawer, or bottom sheet first
      if (document.querySelector('[role="dialog"]')) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        return;
      }

      if (pathnameRef.current !== '/' && (canGoBack || window.history.length > 1)) {
        router.back();
        return;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        void CapacitorApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        setBackHintVisible(true);
        window.setTimeout(() => setBackHintVisible(false), 2000);
      }
    })
      .then((h) => {
        backHandle = h;
      })
      .catch(() => undefined);

    CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      try {
        const parsed = new URL(url);
        const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        if (path && path.startsWith('/')) {
          router.push(path);
        }
      } catch {
        // Ignore malformed deep links
      }
    })
      .then((h) => {
        urlHandle = h;
      })
      .catch(() => undefined);

    const handleExternalLinkClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor || !anchor.href) return;

      const href = anchor.getAttribute('href') ?? '';
      const isExternalScheme =
        href.startsWith('tel:') ||
        href.startsWith('mailto:') ||
        anchor.target === '_blank' ||
        (anchor.href.startsWith('http') &&
          !anchor.href.startsWith(window.location.origin) &&
          !anchor.href.includes('udyogamitra.vercel.app'));

      if (isExternalScheme) {
        event.preventDefault();
        void openExternalUrl(anchor.href);
      }
    };

    document.addEventListener('click', handleExternalLinkClick, true);

    return () => {
      document.removeEventListener('click', handleExternalLinkClick, true);
      if (backHandle) void backHandle.remove().catch(() => undefined);
      if (urlHandle) void urlHandle.remove().catch(() => undefined);
    };
  }, [router]);

  const handleRetryNetwork = async () => {
    try {
      await fetch('/api/health', { cache: 'no-store' });
      setIsOffline(false);
      router.refresh();
    } catch {
      setIsOffline(true);
    }
  };

  return (
    <>
      {isOffline && (
        <div
          role="alert"
          className="fixed inset-x-3 top-16 z-[60] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#E47B00]/40 bg-[#0D4946] px-4 py-3 text-xs font-semibold text-white shadow-2xl"
        >
          <span className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0 text-[#E47B00]" />
            <span>No internet connection. Showing offline view.</span>
          </span>
          <button
            type="button"
            onClick={() => void handleRetryNetwork()}
            className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-xl bg-[#E47B00] px-3 text-[11px] font-bold text-[#1C1C18]"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      {backHintVisible && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#0F2928]/90 px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          Press Back again to exit UdyogaMitra
        </div>
      )}
    </>
  );
}
