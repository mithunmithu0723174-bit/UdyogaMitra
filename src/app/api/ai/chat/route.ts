import { NextResponse } from 'next/server';
import { getServerSessionContext } from '@/lib/auth/session';
import { searchJobs } from '@/lib/data/jobs-repository';
import { generateAssistantReply } from '@/lib/ai/assistant';
import { aiChatRequestSchema } from '@/lib/security/validation';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';

export async function POST(request: Request) {
  try {
    const clientIp = getClientIdentifier(request);
    const chatLimit = Math.max(5, Number(process.env.RATE_LIMIT_PER_MIN || 30));
    const rl = await checkRateLimit({ key: `ai-chat:${clientIp}`, limit: chatLimit, windowSeconds: 60 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many chat messages. Please wait a moment.' },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }
    const parsed = aiChatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter a valid question.' },
        { status: 400 }
      );
    }

    const session = await getServerSessionContext();
    const { jobs } = await searchJobs(
      { includeDemo: true },
      { exposeContact: session.authenticated }
    );

    const response = await generateAssistantReply({
      message: parsed.data.message,
      language: parsed.data.language,
      userRole: session.profile?.role ?? 'guest',
      userName: session.profile?.full_name ?? null,
      history: parsed.data.history,
      liveJobs: jobs,
    });

    return NextResponse.json(response);
  } catch (err) {
    console.error('POST /api/ai/chat error:', err);
    return NextResponse.json({ error: 'Assistant temporarily unavailable.' }, { status: 500 });
  }
}
