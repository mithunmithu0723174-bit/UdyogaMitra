'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Globe, KeyRound, Settings as SettingsIcon, Trash2 } from 'lucide-react';
import { Card, PrimaryButton } from '@/components/ui/Primitives';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { SupportedLanguage } from '@/types/domain';

export default function SettingsPage() {
  const { language, setLanguage } = useLanguage();
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleLanguageSave = async (lang: SupportedLanguage) => {
    setLanguage(lang);
    if (supabase) {
      await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredLanguage: lang }),
      });
    }
    setStatus('Language preference updated!');
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    const res = await fetch('/api/account/delete', { method: 'DELETE' });
    if (res.ok) {
      router.push('/');
      router.refresh();
    } else {
      const data = await res.json();
      setStatus(data.error || 'Account deletion requires active authentication.');
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0D4946]/10 text-[#0D4946]">
          <SettingsIcon className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#0F2928]">
            Account &amp; Accessibility Settings
          </h1>
          <p className="text-sm text-[#526A68]">
            Manage your language, security, and account status.
          </p>
        </div>
      </div>

      {status && (
        <div className="mt-4 rounded-xl border border-[#138985]/30 bg-[#138985]/10 p-3 text-sm font-semibold text-[#0D4946]">
          {status}
        </div>
      )}

      <div className="mt-6 space-y-5">
        <Card className="p-6">
          <div className="font-heading flex items-center gap-2 text-base font-bold text-[#0F2928]">
            <Globe className="h-5 w-5 text-[#138985]" /> Language Preference
          </div>
          <p className="mt-1 text-sm text-[#526A68]">
            Switch interface, voice search, and AI assistant between English, Kannada, and Hindi.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                { code: 'en', label: 'English' },
                { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
                { code: 'hi', label: 'हिन्दी (Hindi)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => void handleLanguageSave(opt.code)}
                className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-bold transition ${
                  language === opt.code
                    ? 'border-[#0D4946] bg-[#0D4946] text-white shadow-sm'
                    : 'border-[#E5DFD1] bg-white text-[#0F2928] hover:border-[#138985] hover:bg-[#FAF7F0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="font-heading flex items-center gap-2 text-base font-bold text-[#0F2928]">
            <KeyRound className="h-5 w-5 text-[#E47B00]" /> Password &amp; Security
          </div>
          <p className="mt-1 text-sm text-[#526A68]">
            Reset your password securely using Supabase Auth recovery.
          </p>
          <Link
            href="/forgot-password"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-[#E5DFD1] bg-white px-4 py-2 text-sm font-bold text-[#0D4946] transition hover:border-[#138985] hover:bg-[#FAF7F0]"
          >
            Reset Password
          </Link>
        </Card>

        <Card className="border-[#D9383A]/30 bg-[#D9383A]/8 p-6">
          <div className="font-heading flex items-center gap-2 text-base font-bold text-[#D9383A]">
            <AlertTriangle className="h-5 w-5" /> Delete Account
          </div>
          <p className="mt-1 text-sm text-[#0F2928]">
            Permanently deletes your UdyogaMitra profile, worker/employer details, and saved jobs.
          </p>
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D9383A]/40 bg-white px-4 py-2 text-sm font-bold text-[#D9383A] transition hover:bg-[#D9383A]/10"
            >
              <Trash2 className="h-4 w-4" /> Request Account Deletion
            </button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <PrimaryButton
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="bg-[#D9383A] hover:bg-[#B82C2E]"
              >
                {deleting ? 'Deleting...' : 'Confirm Permanent Deletion'}
              </PrimaryButton>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-sm font-semibold text-[#526A68] hover:underline"
              >
                Cancel
              </button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
