import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';
import { sanitizeText } from '@/lib/utils/sanitize';
import { logAuditEvent } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const ip = getClientIdentifier(request);
    const rl = await checkRateLimit({ key: `contact:${ip}`, limit: 10, windowSeconds: 600 });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Too many submissions. Please wait.' }, { status: 429 });
    }

    const body = (await request.json()) as {
      name?: string;
      phoneOrEmail?: string;
      subject?: string;
      message?: string;
    };

    if (!body.name || !body.phoneOrEmail || !body.message || body.message.trim().length < 5) {
      return NextResponse.json({ error: 'Please fill in all required fields.' }, { status: 400 });
    }

    await logAuditEvent({
      actorId: null,
      actorRole: 'visitor',
      action: 'contact_inquiry_submitted',
      entityType: 'support',
      details: {
        name: sanitizeText(body.name, 100),
        contact: sanitizeText(body.phoneOrEmail, 120),
        subject: sanitizeText(body.subject ?? 'General Support', 120),
        message: sanitizeText(body.message, 1500),
      },
      ipAddress: ip,
    });

    return NextResponse.json({
      ok: true,
      message: 'Thank you! Your inquiry has been recorded for our support team.',
    });
  } catch (err) {
    console.error('POST /api/contact error:', err);
    return NextResponse.json({ error: 'Failed to submit inquiry.' }, { status: 500 });
  }
}
