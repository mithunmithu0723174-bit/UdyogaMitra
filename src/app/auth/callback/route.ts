import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const VALID_OTP_TYPES = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

async function resolveVerifiedRedirectPath(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  requestedNext: string,
  otpType?: EmailOtpType | null
): Promise<string> {
  if (otpType === 'recovery' || requestedNext === '/reset-password') {
    return '/reset-password';
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return requestedNext;

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const metaRole = meta.role === 'employer' ? 'employer' : 'worker';

  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle<{ role: string }>();

  let resolvedRole = existingProfile?.role;
  if (!resolvedRole) {
    resolvedRole = metaRole;
    await supabase.from('profiles').upsert(
      {
        id: user.id,
        role: metaRole,
        full_name:
          typeof meta.full_name === 'string' && meta.full_name.trim()
            ? meta.full_name.trim().slice(0, 120)
            : 'UdyogaMitra User',
        email: user.email ?? null,
        mobile_number:
          typeof meta.mobile_number === 'string' ? meta.mobile_number : null,
        preferred_language:
          meta.preferred_language === 'kn' || meta.preferred_language === 'hi'
            ? meta.preferred_language
            : 'en',
      },
      { onConflict: 'id' }
    );
  }

  if (resolvedRole === 'employer') {
    const { data: existingEmp } = await supabase
      .from('employer_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!existingEmp) {
      await supabase.from('employer_profiles').insert({
        user_id: user.id,
        business_name:
          typeof meta.business_name === 'string' && meta.business_name.trim()
            ? meta.business_name.trim().slice(0, 160)
            : 'My Enterprise',
        owner_name:
          typeof meta.owner_name === 'string' && meta.owner_name.trim()
            ? meta.owner_name.trim().slice(0, 120)
            : typeof meta.full_name === 'string' && meta.full_name.trim()
            ? meta.full_name.trim().slice(0, 120)
            : 'Employer',
        mobile_number:
          typeof meta.mobile_number === 'string' ? meta.mobile_number : '',
        email: user.email ?? null,
        business_category:
          typeof meta.business_category === 'string' && meta.business_category.trim()
            ? meta.business_category.trim()
            : 'Construction',
        business_location:
          typeof meta.business_location === 'string' && meta.business_location.trim()
            ? meta.business_location.trim()
            : 'Bengaluru, Karnataka',
        business_address:
          typeof meta.business_address === 'string' && meta.business_address.trim()
            ? meta.business_address.trim()
            : 'Address pending update',
        state: typeof meta.state === 'string' && meta.state.trim() ? meta.state.trim() : 'Karnataka',
        district: typeof meta.district === 'string' ? meta.district.trim() : '',
      });
    }
  }

  const roleDefault =
    resolvedRole === 'admin'
      ? '/admin'
      : resolvedRole === 'employer'
      ? '/employer'
      : '/worker';

  if (!requestedNext || requestedNext === '/' || requestedNext === '/login') {
    return roleDefault;
  }
  return requestedNext;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const otpTypeRaw = searchParams.get('type') as EmailOtpType | null;
  const errParam = searchParams.get('error');
  const errCode = searchParams.get('error_code');
  const nextRaw = searchParams.get('next') ?? '/';
  const safeNext =
    nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/';

  if (errParam || errCode) {
    const dest = new URL('/login', origin);
    dest.searchParams.set('error', errCode === 'otp_expired' ? 'link_expired' : 'auth_callback_failed');
    if (safeNext !== '/') dest.searchParams.set('next', safeNext);
    return NextResponse.redirect(dest);
  }

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const target = await resolveVerifiedRedirectPath(supabase, safeNext, otpTypeRaw);
        return NextResponse.redirect(new URL(target, origin));
      }

      // Cross-device/email-client clicks verify email on Supabase before redirecting without local PKCE verifier.
      const msg = error.message.toLowerCase();
      if (msg.includes('code verifier') || msg.includes('pkce') || msg.includes('both auth code')) {
        if (otpTypeRaw === 'recovery' || safeNext === '/reset-password') {
          return NextResponse.redirect(new URL('/reset-password?error=pkce_mismatch', origin));
        }
        const dest = new URL('/login', origin);
        dest.searchParams.set('verified', '1');
        if (safeNext !== '/') dest.searchParams.set('next', safeNext);
        return NextResponse.redirect(dest);
      }
    } else if (tokenHash && otpTypeRaw && VALID_OTP_TYPES.has(otpTypeRaw)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: otpTypeRaw,
      });
      if (!error) {
        const target = await resolveVerifiedRedirectPath(supabase, safeNext, otpTypeRaw);
        return NextResponse.redirect(new URL(target, origin));
      }
      const dest = new URL('/login', origin);
      dest.searchParams.set('error', 'link_expired');
      if (safeNext !== '/') dest.searchParams.set('next', safeNext);
      return NextResponse.redirect(dest);
    }
  }

  return NextResponse.redirect(
    new URL(`/login?error=auth_callback_failed`, origin)
  );
}
