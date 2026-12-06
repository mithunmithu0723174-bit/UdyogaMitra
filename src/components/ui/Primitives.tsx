import React from 'react';
import Link from 'next/link';
import { AlertTriangle, Wrench } from 'lucide-react';

export function BrandMark({
  size = 'md',
  surface = 'light',
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  surface?: 'light' | 'dark';
}) {
  const sizes = {
    sm: 'h-9 w-9 rounded-xl p-1',
    md: 'h-11 w-11 rounded-xl p-1.5',
    lg: 'h-14 w-14 rounded-2xl p-1.5',
    xl: 'h-16 w-16 rounded-2xl p-2',
  };
  const chrome =
    surface === 'dark'
      ? 'bg-white/95 shadow-md ring-1 ring-[#138985]/35'
      : 'bg-white shadow-xs ring-1 ring-[#0D4946]/12';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden transition-transform duration-200 ${chrome} ${sizes[size]}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="UdyogaMitra logo"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#E5DFD1] bg-white shadow-[0_1px_2px_rgba(13,73,70,0.04),0_10px_28px_-16px_rgba(13,73,70,0.10)] transition-all duration-200 hover:border-[#138985]/45 hover:shadow-[0_6px_16px_rgba(13,73,70,0.07),0_16px_34px_-16px_rgba(13,73,70,0.14)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  variant?: 'blue' | 'teal' | 'green' | 'amber' | 'saffron' | 'red' | 'neutral';
  className?: string;
}) {
  const styles: Record<string, string> = {
    blue: 'bg-[#0D4946]/8 text-[#0D4946] border-[#0D4946]/20',
    teal: 'bg-[#138985]/10 text-[#0D4946] border-[#138985]/30',
    green: 'bg-[#138985]/12 text-[#0D4946] border-[#138985]/35',
    amber: 'bg-[#FFF5E8] text-[#B85F00] border-[#E47B00]/30',
    saffron: 'bg-[#E47B00]/12 text-[#B85F00] border-[#E47B00]/35',
    red: 'bg-red-50 text-[#D9383A] border-red-200',
    neutral: 'bg-[#FAF7F0] text-[#526A68] border-[#E5DFD1]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-tight ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PrimaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0D4946] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#093533] hover:shadow-md active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

export function AccentButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#E47B00] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#C96A00] hover:shadow-md active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#D9D1C0] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F2928] shadow-2xs transition-all duration-150 hover:border-[#138985]/60 hover:bg-[#FAF7F0] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

export function SetupRequiredBanner({
  title = 'Supabase Backend Setup Required',
  message = 'Connect your Supabase URL, Anon Key, and Service Role Key in .env.local or Vercel Environment Variables to enable live authentication, database storage, and dashboards.',
}: {
  title?: string;
  message?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E47B00]/35 bg-[#FFF6EA] p-5 text-[#0F2928] shadow-xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E47B00]/15 text-[#E47B00]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#0D4946]">{title}</h3>
            <p className="mt-0.5 text-sm leading-relaxed text-[#526A68]">{message}</p>
          </div>
        </div>
        <Link
          href="/setup"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-[#0D4946] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#093533]"
        >
          <Wrench className="h-4 w-4 text-[#E47B00]" />
          Open Setup Guide
        </Link>
      </div>
    </div>
  );
}
