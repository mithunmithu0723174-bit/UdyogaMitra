import 'server-only';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { hasTwilioConfig } from '@/lib/env';

export async function createNotification(params: {
  userId: string;
  type:
    | 'matching_job'
    | 'new_application'
    | 'application_status'
    | 'employer_acceptance'
    | 'job_cancelled'
    | 'job_reminder'
    | 'announcement'
    | 'verification_update'
    | 'report_update'
    | 'message';
  title: string;
  message: string;
  linkUrl?: string;
  metadata?: Record<string, unknown>;
  smsPhone?: string | null;
}) {
  const admin = getSupabaseAdminClient();
  const writer = admin ?? (await createSupabaseServerClient());
  if (!writer) return;

  try {
    await writer.from('notifications').insert({
      user_id: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link_url: params.linkUrl ?? null,
      metadata: params.metadata ?? {},
    });

    if (params.smsPhone && hasTwilioConfig()) {
      const sid = process.env.TWILIO_ACCOUNT_SID!;
      const token = process.env.TWILIO_AUTH_TOKEN!;
      const from = process.env.TWILIO_FROM_NUMBER!;
      const body = new URLSearchParams({
        To: params.smsPhone,
        From: from,
        Body: `UdyogaMitra: ${params.title} - ${params.message}`.slice(0, 155),
      });
      await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      });
    }
  } catch (err) {
    console.error('Notification dispatch failed:', err);
  }
}
