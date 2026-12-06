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
        <SettingsIcon className="h-7 w-7 text-[#10243A]" />
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Account & Accessibility Settings</h1>
          <p className="text-sm text-slate-600">
            Manage your language, security, and account status.
          </p>
        </div>
      </div>

      {status && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-[#10243A]">
          {status}
        </div>
      )}

      <div className="mt-6 space-y-5">
        <Card className="p-6">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Globe className="h-5 w-5 text-[#10243A]" /> Language Preference
          </div>
          <p className="mt-1 text-sm text-slate-600">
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
                className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-bold ${
                  language === opt.code
                    ? 'border-[#10243A] bg-[#10243A] text-white'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <KeyRound className="h-5 w-5 text-[#10243A]" /> Password & Security
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Reset your password securely using Supabase Auth recovery.
          </p>
          <Link
            href="/forgot-password"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
          >
            Reset Password
          </Link>
        </Card>

        <Card className="border-rose-200 bg-rose-50/40 p-6">
          <div className="flex items-center gap-2 text-base font-bold text-rose-900">
            <AlertTriangle className="h-5 w-5" /> Delete Account
          </div>
          <p className="mt-1 text-sm text-rose-800">
            Permanently deletes your UdyogaMitra profile, worker/employer details, and saved jobs.
          </p>
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-300 bg-white px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" /> Request Account Deletion
            </button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <PrimaryButton
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="bg-rose-700 hover:bg-rose-800"
              >
                {deleting ? 'Deleting...' : 'Confirm Permanent Deletion'}
              </PrimaryButton>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-sm font-semibold text-slate-700 hover:underline"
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
