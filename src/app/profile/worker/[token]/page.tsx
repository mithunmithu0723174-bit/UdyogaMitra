import React, { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Award, CheckCircle2, IndianRupee, MapPin, ShieldCheck } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import { Badge, Card, SetupRequiredBanner } from '@/components/ui/Primitives';
import { LogoLoader } from '@/components/ui/LogoLoader';

interface SharedCardData {
  id: string;
  full_name: string;
  avatar_url: string | null;
  district: string;
  state: string;
  city_or_village: string;
  current_location_approx: string;
  preferred_work_location: string;
  experience_years: number;
  previous_experience: string;
  expected_daily_wage: number | null;
  available_days: string[];
  is_available: boolean;
  languages_known: string[];
  bio_ai_enhanced: string | null;
  reliability_score: number;
  verified_completions_count: number;
  profile_completion_pct: number;
  skills: Array<{
    slug: string;
    name_en: string;
    name_kn: string;
    name_hi: string;
    proficiency_level: string;
  }>;
}

async function SharedWorkerContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <SetupRequiredBanner />
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const res = supabase
    ? await supabase.rpc('get_shared_worker_card', { p_share_token: token })
    : { data: null, error: null };

  const card = (res.data ?? null) as SharedCardData | null;

  if (!card) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <Card className="p-8">
          <h1 className="font-heading text-xl font-extrabold text-[#0F2928]">
            Worker Profile Not Found
          </h1>
          <p className="mt-2 text-sm text-[#526A68]">
            This share link may be invalid or the account may currently be inactive.
          </p>
          <Link
            href="/find-jobs"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#0D4946] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#093533]"
          >
            Back to UdyogaMitra
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-4">
          {card.avatar_url ? (
            <Image
              src={card.avatar_url}
              alt={card.full_name}
              width={80}
              height={80}
              className="h-20 w-20 rounded-2xl border border-[#E5DFD1] object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#0D4946] text-2xl font-extrabold text-white shadow-sm">
              {card.full_name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-extrabold text-[#0F2928]">
                {card.full_name}
              </h1>
              <Badge variant={card.is_available ? 'teal' : 'neutral'}>
                {card.is_available ? 'Available for Work' : 'Currently Unavailable'}
              </Badge>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#526A68]">
              <MapPin className="h-4 w-4 text-[#138985]" />
              {card.current_location_approx || `${card.city_or_village}, ${card.district}`} (
              {card.state})
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3.5">
            <p className="text-xs font-bold text-[#526A68]">Expected Daily Wage</p>
            <p className="mt-1 flex items-center gap-1 font-heading text-lg font-extrabold text-[#138985]">
              <IndianRupee className="h-4 w-4" />
              {card.expected_daily_wage ?? 'Negotiable'} / day
            </p>
          </div>
          <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3.5">
            <p className="text-xs font-bold text-[#526A68]">Experience</p>
            <p className="mt-1 font-heading text-lg font-extrabold text-[#0F2928]">
              {card.experience_years} Years
            </p>
          </div>
          <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3.5">
            <p className="text-xs font-bold text-[#526A68]">Verified Completions</p>
            <p className="mt-1 flex items-center gap-1.5 font-heading text-lg font-extrabold text-[#0D4946]">
              <Award className="h-4 w-4 text-[#E47B00]" />
              {card.verified_completions_count}
            </p>
          </div>
        </div>

        {card.bio_ai_enhanced && (
          <div className="mt-5 rounded-xl border border-[#138985]/25 bg-[#138985]/8 p-4 text-sm text-[#0F2928]">
            <p className="text-xs font-bold uppercase text-[#0D4946]">Profile Summary</p>
            <p className="mt-1">{card.bio_ai_enhanced}</p>
          </div>
        )}

        <div className="mt-5">
          <h2 className="font-heading text-sm font-bold text-[#0F2928]">Skills &amp; Trades</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {card.skills.map((s) => (
              <Badge key={s.slug} variant="teal">
                <CheckCircle2 className="h-3.5 w-3.5" /> {s.name_en} ({s.name_kn})
              </Badge>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-xl border border-[#138985]/25 bg-[#FAF7F0] p-3 text-xs font-semibold text-[#0D4946]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#138985]" />
          <span>
            Privacy Notice: Exact home address, phone number, and bank/UPI preferences are intentionally hidden on shared worker cards.
          </span>
        </div>
      </Card>
    </div>
  );
}

export default function SharedWorkerCardPage(props: { params: Promise<{ token: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-3xl justify-center px-4 py-16">
          <LogoLoader variant="route" label="Loading shared worker profile..." />
        </div>
      }
    >
      <SharedWorkerContent params={props.params} />
    </Suspense>
  );
}
