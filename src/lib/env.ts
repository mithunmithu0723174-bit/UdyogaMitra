export interface SetupDiagnostics {
  supabaseConfigured: boolean;
  serviceRoleConfigured: boolean;
  aiConfigured: boolean;
  aiMode: 'vercel_ai_gateway' | 'gemini_direct' | 'openai_direct' | 'rule_based_fallback';
  mapsMode: 'google_maps' | 'openstreetmap';
  smsConfigured: boolean;
  captchaConfigured: boolean;
  captchaMode: 'cloudflare_turnstile' | 'signed_challenge';
  rateLimitMode: 'upstash_redis' | 'memory_fallback';
  missingEnvKeys: string[];
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && anon && url.startsWith('https://'));
}

export function hasServiceRoleKey(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

const VERCEL_REQ_CONTEXT_SYMBOL = Symbol.for('@vercel/request-context');

/** Reads Vercel OIDC auth from request context headers or process env. */
export function hasVercelOidcToken(): boolean {
  if (process.env.VERCEL_OIDC_TOKEN?.trim()) {
    return true;
  }
  const reqCtx = (
    globalThis as Record<
      symbol,
      { get?: () => { headers?: Record<string, string | undefined> } } | undefined
    >
  )[VERCEL_REQ_CONTEXT_SYMBOL];
  const headerToken = reqCtx?.get?.()?.headers?.['x-vercel-oidc-token'];
  return Boolean(typeof headerToken === 'string' && headerToken.trim());
}

/** Normalizes the configured AI Gateway model ID from project or shared env vars. */
export function getAiGatewayModelId(): string {
  const gatewayModel = process.env.AI_GATEWAY_MODEL?.trim();
  if (gatewayModel) {
    return gatewayModel;
  }
  const sharedGeminiModel = process.env.GEMINI_MODEL?.trim();
  if (!sharedGeminiModel) {
    return 'google/gemini-2.5-flash';
  }
  return sharedGeminiModel.includes('/') ? sharedGeminiModel : `google/${sharedGeminiModel}`;
}

export function getAiProviderStatus(): {
  configured: boolean;
  mode: SetupDiagnostics['aiMode'];
  modelId: string;
} {
  const modelId = getAiGatewayModelId();
  if (process.env.AI_GATEWAY_API_KEY?.trim() || hasVercelOidcToken()) {
    return { configured: true, mode: 'vercel_ai_gateway', modelId };
  }
  if (process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) {
    const directModel =
      process.env.GEMINI_MODEL?.trim().replace(/^google\//, '') || 'gemini-2.5-flash';
    return { configured: true, mode: 'gemini_direct', modelId: directModel };
  }
  if (process.env.OPENAI_API_KEY?.trim()) {
    return { configured: true, mode: 'openai_direct', modelId: 'gpt-4o-mini' };
  }
  return { configured: false, mode: 'rule_based_fallback', modelId: 'deterministic-hybrid-v1' };
}

export function getMapsConfig(): {
  mode: 'google_maps' | 'openstreetmap';
  googleMapsConfigured: boolean;
} {
  const hasGoogle = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim());
  return {
    mode: hasGoogle ? 'google_maps' : 'openstreetmap',
    googleMapsConfigured: hasGoogle,
  };
}

export function hasTwilioConfig(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_FROM_NUMBER?.trim()
  );
}

export function getCaptchaConfig(): {
  configured: boolean;
  mode: 'cloudflare_turnstile' | 'signed_challenge';
  siteKey: string | null;
} {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;
  const secret =
    process.env.TURNSTILE_SECRET?.trim() || process.env.TURNSTILE_SECRET_KEY?.trim() || '';
  if (siteKey && secret) {
    return {
      configured: true,
      mode: 'cloudflare_turnstile',
      siteKey,
    };
  }
  return {
    configured: false,
    mode: 'signed_challenge',
    siteKey: null,
  };
}

export function getSetupDiagnostics(): SetupDiagnostics {
  const missingEnvKeys: string[] = [];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) {
    missingEnvKeys.push('NEXT_PUBLIC_SUPABASE_URL');
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()) {
    missingEnvKeys.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    missingEnvKeys.push('SUPABASE_SERVICE_ROLE_KEY');
  }

  const ai = getAiProviderStatus();
  const maps = getMapsConfig();
  const captcha = getCaptchaConfig();
  const hasRedis = Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );

  return {
    supabaseConfigured: isSupabaseConfigured(),
    serviceRoleConfigured: hasServiceRoleKey(),
    aiConfigured: ai.configured,
    aiMode: ai.mode,
    mapsMode: maps.mode,
    smsConfigured: hasTwilioConfig(),
    captchaConfigured: captcha.configured,
    captchaMode: captcha.mode,
    rateLimitMode: hasRedis ? 'upstash_redis' : 'memory_fallback',
    missingEnvKeys,
  };
}
