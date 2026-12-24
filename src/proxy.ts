import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED_PREFIXES = [
  '/worker',
  '/employer',
  '/admin',
  '/saved-jobs',
  '/notifications',
  '/applications',
  '/settings',
  '/profile/employer',
];

const EXPLOIT_PROBE_PATTERNS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/wp-admin/i,
  /^\/wp-login\.php/i,
  /^\/wp-content/i,
  /^\/phpmyadmin/i,
  /^\/xmlrpc\.php/i,
];

const OWN_VERCEL_ORIGIN_REGEX = /^https:\/\/udyogamitra(?:-[a-z0-9-]+)?\.vercel\.app$/i;
const CAPACITOR_NATIVE_ORIGINS = new Set([
  'https://localhost',
  'capacitor://localhost',
  'ionic://localhost',
]);

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://unpkg.com https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.supabase.co https://maps.googleapis.com https://maps.gstatic.com https://*.googleapis.com https://*.gstatic.com https://*.googleusercontent.com https://unpkg.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://nominatim.openstreetmap.org https://maps.googleapis.com https://maps.gstatic.com https://challenges.cloudflare.com https://accounts.google.com https://oauth2.googleapis.com",
  "frame-src 'self' https://challenges.cloudflare.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ');

export function isNativeCapacitorOrigin(origin: string | null): boolean {
  return Boolean(origin && CAPACITOR_NATIVE_ORIGINS.has(origin.toLowerCase()));
}

export function isAllowedOrigin(
  origin: string | null,
  requestOrigin: string,
  configuredAppUrl?: string | null
): boolean {
  if (!origin) return true;
  if (origin === requestOrigin) return true;
  if (isNativeCapacitorOrigin(origin)) return true;
  if (configuredAppUrl) {
    try {
      if (origin === new URL(configuredAppUrl).origin) return true;
    } catch {
      // ignore malformed URL
    }
  }
  if (OWN_VERCEL_ORIGIN_REGEX.test(origin)) return true;
  return false;
}

function applySecurityHeaders(response: NextResponse) {
  response.headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=63072000; includeSubDomains; preload'
  );
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  response.headers.set('X-DNS-Prefetch-Control', 'off');
  response.headers.set(
    'Permissions-Policy',
    'camera=(self), geolocation=(self), microphone=(self), payment=(), usb=()'
  );
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (EXPLOIT_PROBE_PATTERNS.some((pattern) => pattern.test(pathname))) {
    return applySecurityHeaders(
      new NextResponse('Not Found', { status: 404 })
    );
  }

  // Forward fallback Supabase auth verification params landing on "/" directly to /auth/callback
  if (
    pathname === '/' &&
    request.method === 'GET' &&
    (request.nextUrl.searchParams.has('code') ||
      (request.nextUrl.searchParams.has('token_hash') &&
        request.nextUrl.searchParams.has('type')))
  ) {
    const callbackUrl = new URL('/auth/callback', request.url);
    callbackUrl.search = request.nextUrl.search;
    return applySecurityHeaders(NextResponse.redirect(callbackUrl));
  }

  // Strict origin/CSRF + CORS checks for API endpoints
  if (pathname.startsWith('/api/')) {
    const origin = request.headers.get('origin');
    const secFetchSite = request.headers.get('sec-fetch-site');
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    const requestOrigin = request.nextUrl.origin;
    const isAllowed = isAllowedOrigin(origin, requestOrigin, appUrl);
    const isNativeOrigin = isNativeCapacitorOrigin(origin);
    const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method);

    if (isMutating && (!isAllowed || (secFetchSite === 'cross-site' && !isNativeOrigin))) {
      return applySecurityHeaders(
        NextResponse.json(
          { error: 'Cross-origin state-changing request rejected.' },
          { status: 403 }
        )
      );
    }

    if (request.method === 'OPTIONS') {
      const preflight = new NextResponse(null, { status: isAllowed ? 204 : 403 });
      if (isAllowed && origin) {
        preflight.headers.set('Access-Control-Allow-Origin', origin);
        preflight.headers.set('Access-Control-Allow-Credentials', 'true');
        preflight.headers.set('Vary', 'Origin');
      }
      preflight.headers.set(
        'Access-Control-Allow-Methods',
        'GET, POST, PATCH, PUT, DELETE, OPTIONS'
      );
      preflight.headers.set(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization'
      );
      return applySecurityHeaders(preflight);
    }

    const res = NextResponse.next();
    if (isAllowed && origin) {
      res.headers.set('Access-Control-Allow-Origin', origin);
      res.headers.set('Access-Control-Allow-Credentials', 'true');
      res.headers.set('Vary', 'Origin');
    }
    if (pathname !== '/api/health' && pathname !== '/api/categories') {
      res.headers.set('Cache-Control', 'no-store, private');
    }
    return applySecurityHeaders(res);
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnon) {
    return applySecurityHeaders(response);
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected =
    pathname !== '/admin/login' &&
    PROTECTED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

  if (isProtected && !user) {
    const loginPath = pathname === '/admin' || pathname.startsWith('/admin/') ? '/admin/login' : '/login';
    const loginUrl = new URL(loginPath, request.url);
    loginUrl.searchParams.set('next', pathname);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  return applySecurityHeaders(response);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|icons/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
