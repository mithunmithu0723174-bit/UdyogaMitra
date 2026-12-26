/**
 * Resolves the canonical web origin for Supabase email confirmation / password recovery redirects.
 * Uses the current localhost or production origin directly, while preferring NEXT_PUBLIC_APP_URL
 * over protected Vercel preview URLs so email links clicked on phones open cleanly without SSO gates.
 */
export function getAuthEmailRedirectOrigin(): string {
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (typeof window === 'undefined') {
    return configuredAppUrl?.replace(/\/+$/, '') || 'http://localhost:3000';
  }
  const { origin, hostname } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return origin;
  }
  if (configuredAppUrl) {
    try {
      const configuredOrigin = new URL(configuredAppUrl).origin;
      if (origin === configuredOrigin) return origin;
      if (hostname.endsWith('.vercel.app') && origin !== configuredOrigin) {
        return configuredOrigin;
      }
    } catch {
      // Fall back to current origin if configured URL is malformed
    }
  }
  return origin;
}

/**
 * Resolves a safe internal path and triggers a full document navigation.
 * Used for auth transitions (sign-in, sign-out, account switch, password recovery)
 * so Server Components, middleware proxy, and <NavbarServer /> see updated cookies immediately.
 */
export function navigateHard(path: string, fallback = '/'): void {
  const safePath =
    path.startsWith('/') && !path.startsWith('//') ? path : fallback;
  const targetUrl = new URL(safePath, window.location.origin).toString();
  window.location.assign(targetUrl);
}
