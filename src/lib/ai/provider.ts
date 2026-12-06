import 'server-only';
import type { LanguageModel } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';

export function resolveLanguageModel(): {
  model: LanguageModel | string | null;
  source: 'vercel_ai_gateway' | 'gemini_direct' | 'openai_direct' | 'none';
} {
  if (process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim()) {
    const gatewayModel = process.env.AI_GATEWAY_MODEL?.trim() || 'google/gemini-2.5-flash';
    return { model: gatewayModel, source: 'vercel_ai_gateway' };
  }

  const geminiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();

  if (geminiKey) {
    const google = createGoogleGenerativeAI({ apiKey: geminiKey });
    return { model: google('gemini-2.5-flash'), source: 'gemini_direct' };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    const openai = createOpenAI({ apiKey: openaiKey });
    return { model: openai('gpt-4o-mini'), source: 'openai_direct' };
  }

  return { model: null, source: 'none' };
}
