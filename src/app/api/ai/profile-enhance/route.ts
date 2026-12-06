import { NextResponse } from 'next/server';
import { generateText } from 'ai';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { resolveLanguageModel } from '@/lib/ai/provider';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import { sanitizeText } from '@/lib/utils/sanitize';

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;

    const rl = await checkRateLimit({
      key: `ai-enhance:${session.userId}`,
      limit: 20,
      windowSeconds: 300,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
    }

    const body = (await request.json()) as {
      mode?: 'worker_bio' | 'job_description';
      language?: 'en' | 'kn' | 'hi';
      skills?: string[];
      experienceYears?: number;
      district?: string;
      notes?: string;
      jobTitle?: string;
      wageRange?: string;
    };

    const mode = body.mode ?? 'worker_bio';
    const lang = body.language ?? session.profile?.preferred_language ?? 'en';
    const skills = (body.skills ?? []).map((s) => sanitizeText(s, 60)).filter(Boolean);
    const notes = sanitizeText(body.notes ?? '', 600);
    const district = sanitizeText(body.district ?? 'Karnataka', 80);

    const fallbackText =
      mode === 'worker_bio'
        ? lang === 'kn'
          ? `${district} ಪ್ರದೇಶದಲ್ಲಿ ${body.experienceYears ?? 1}+ ವರ್ಷಗಳ ಅನುಭವ ಹೊಂದಿರುವ ನಂಬಿಕಸ್ತ ಕೆಲಸಗಾರ. ಕೌಶಲ್ಯಗಳು: ${
              skills.join(', ') || 'ಸಾಮಾನ್ಯ ಕೆಲಸ'
            }. ಸಮಯಪಾಲನೆ ಮತ್ತು ಸುರಕ್ಷತಾ ನಿಯಮಗಳೊಂದಿಗೆ ಗುಣಮಟ್ಟದ ಕೆಲಸ ನಿರ್ವಹಿಸುತ್ತಾರೆ.`
          : lang === 'hi'
          ? `${district} क्षेत्र में ${body.experienceYears ?? 1}+ वर्षों के अनुभव के साथ भरोसेमंद श्रमिक। प्रमुख कौशल: ${
              skills.join(', ') || 'सामान्य कार्य'
            }। समय पर उपस्थिति और सुरक्षित कार्य की गारंटी।`
          : `Reliable worker in ${district} with ${
              body.experienceYears ?? 1
            }+ years of hands-on experience in ${
              skills.join(', ') || 'local site operations'
            }. Punctual, safety-conscious, and available for daily-wage and short-term projects.${
              notes ? ` Background: ${notes}` : ''
            }`
        : `Looking for dependable workers for ${sanitizeText(
            body.jobTitle ?? 'site project',
            120
          )} in ${district}. Required skills: ${
            skills.join(', ') || 'General site assistance'
          }. Fair daily pay (${sanitizeText(
            body.wageRange ?? 'standard daily wage',
            60
          )}), clear working hours, and safe work environment.`;

    const { model } = resolveLanguageModel();
    if (!model) {
      return NextResponse.json({ generatedText: fallbackText, engineSource: 'rule_based' });
    }

    const langName = lang === 'kn' ? 'Kannada' : lang === 'hi' ? 'Hindi' : 'English';
    try {
      const { text } = await generateText({
        model,
        instructions: `Write a clear, honest, respectful ${
          mode === 'worker_bio' ? 'worker profile summary (2-3 sentences)' : 'daily-wage job description (3-4 sentences)'
        } in ${langName}. Use only the facts given. Do not fabricate credentials or past employers.`,
        prompt: JSON.stringify({
          mode,
          skills,
          experienceYears: body.experienceYears,
          district,
          notes,
          jobTitle: body.jobTitle,
          wageRange: body.wageRange,
        }),
        abortSignal: AbortSignal.timeout(8000),
      });

      return NextResponse.json({
        generatedText: text.trim() || fallbackText,
        engineSource: 'hybrid_ai',
      });
    } catch {
      return NextResponse.json({ generatedText: fallbackText, engineSource: 'rule_based' });
    }
  } catch (err) {
    console.error('POST /api/ai/profile-enhance error:', err);
    return NextResponse.json({ error: 'Generation failed.' }, { status: 500 });
  }
}
