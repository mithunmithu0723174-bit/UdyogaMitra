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
