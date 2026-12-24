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
    md: 'h-11 w-11 rounded-2xl p-1.5',
    lg: 'h-14 w-14 rounded-2xl p-1.5',
    xl: 'h-16 w-16 rounded-2xl p-2',
  };
  const chrome =
    surface === 'dark'
      ? 'bg-white shadow-[0_8px_24px_-6px_rgba(16,185,129,0.45)] ring-2 ring-white/25'
      : 'bg-white shadow-[0_4px_14px_-4px_rgba(6,78,70,0.18)] ring-1 ring-[#064E46]/12';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden transition-transform duration-200 hover:scale-[1.03] ${chrome} ${sizes[size]}`}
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
      className={`rounded-3xl border border-[#D8E5E2] bg-white shadow-[0_2px_4px_rgba(6,78,70,0.03),0_14px_34px_-18px_rgba(6,78,70,0.12)] transition-all duration-250 hover:border-[#10B981]/50 hover:shadow-[0_12px_28px_-14px_rgba(6,78,70,0.16),0_22px_46px_-22px_rgba(15,118,110,0.18)] ${className}`}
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
  variant?: 'blue' | 'teal' | 'green' | 'amber' | 'saffron' | 'red' | 'neutral' | 'glass';
  className?: string;
}) {
  const styles: Record<string, string> = {
    blue: 'bg-[#064E46]/8 text-[#064E46] border-[#064E46]/18',
    teal: 'bg-[#0D9488]/10 text-[#065F56] border-[#0D9488]/28',
    green: 'bg-[#10B981]/12 text-[#065F46] border-[#10B981]/30',
    amber: 'bg-[#FFF7ED] text-[#C2410C] border-[#F97316]/30',
    saffron: 'bg-[#F97316]/12 text-[#C2410C] border-[#F97316]/32',
    red: 'bg-red-50 text-[#DC2626] border-red-200',
    neutral: 'bg-[#F2F7F6] text-[#46635F] border-[#D8E5E2]',
    glass: 'bg-white/12 text-white border-white/22 backdrop-blur-md',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-tight ${styles[variant]} ${className}`}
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
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#064E46] via-[#0A6A5F] to-[#0F766E] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_-8px_rgba(6,78,70,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#043832] hover:to-[#0D655E] hover:shadow-[0_14px_28px_-10px_rgba(6,78,70,0.65)] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] via-[#F07113] to-[#EA580C] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_24px_-8px_rgba(249,115,22,0.62)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#EA580C] hover:to-[#C2410C] hover:shadow-[0_14px_30px_-10px_rgba(234,88,12,0.72)] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#CBDAD6] bg-white px-4 py-2.5 text-sm font-bold text-[#0B2421] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0D9488]/60 hover:bg-[#F2F7F6] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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
    <div className="rounded-3xl border border-[#F97316]/35 bg-gradient-to-r from-[#FFF7ED] via-white to-[#FFF7ED] p-5 text-[#0B2421] shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F97316]/15 text-[#EA580C]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-extrabold text-[#064E46]">{title}</h3>
            <p className="mt-0.5 text-sm leading-relaxed text-[#46635F]">{message}</p>
          </div>
        </div>
        <Link
          href="/setup"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-[#064E46] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#043832]"
        >
          <Wrench className="h-4 w-4 text-[#F97316]" />
          Open Setup Guide
        </Link>
      </div>
    </div>
  );
}
