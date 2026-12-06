import 'server-only';
import { isSupabaseConfigured } from '@/lib/env';

export interface SupabasePhoneAuthStatus {
  supabaseConfigured: boolean;
  phoneProviderEnabled: boolean;
  smsProvider: string | null;
  phoneAutoconfirm: boolean;
  checkedAt: string;
  probeError?: string | null;
}

interface GoTrueSettingsResponse {
  external?: {
    phone?: boolean;
    email?: boolean;
  };
  phone_autoconfirm?: boolean;
  sms_provider?: string;
}

export async function probeSupabasePhoneAuth(): Promise<SupabasePhoneAuthStatus> {
  const checkedAt = new Date().toISOString();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!isSupabaseConfigured() || !url || !anonKey) {
    return {
      supabaseConfigured: false,
      phoneProviderEnabled: false,
      smsProvider: null,
      phoneAutoconfirm: false,
      checkedAt,
      probeError: 'Supabase project URL and anon key are not configured.',
    };
  }

  try {
    const res = await fetch(`${url.replace(/\/+$/, '')}/auth/v1/settings`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
    });

    if (!res.ok) {
      return {
        supabaseConfigured: true,
        phoneProviderEnabled: false,
        smsProvider: null,
        phoneAutoconfirm: false,
        checkedAt,
        probeError: `Supabase Auth settings probe returned HTTP ${res.status}.`,
      };
    }

    const data = (await res.json()) as GoTrueSettingsResponse;
    return {
      supabaseConfigured: true,
      phoneProviderEnabled: Boolean(data.external?.phone),
      smsProvider: typeof data.sms_provider === 'string' ? data.sms_provider : null,
      phoneAutoconfirm: Boolean(data.phone_autoconfirm),
      checkedAt,
      probeError: null,
    };
  } catch (err) {
    return {
      supabaseConfigured: true,
      phoneProviderEnabled: false,
      smsProvider: null,
      phoneAutoconfirm: false,
      checkedAt,
      probeError: err instanceof Error ? err.message : 'Unable to reach Supabase Auth settings.',
    };
  }
}
