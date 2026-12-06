import React from 'react';
import Link from 'next/link';
import { AlertTriangle, Wrench } from 'lucide-react';

export function BrandMark({
  size = 'md',
  surface = 'light',
}: {
  size?: 'sm' | 'md' | 'lg';
  surface?: 'light' | 'dark';
}) {
  const sizes = {
    sm: 'h-9 w-9 rounded-xl p-1',
    md: 'h-11 w-11 rounded-xl p-1.5',
    lg: 'h-14 w-14 rounded-2xl p-1.5',
  };
  const chrome =
    surface === 'dark'
      ? 'bg-white/95 shadow-sm ring-1 ring-white/25'
      : 'bg-white shadow-xs ring-1 ring-slate-200/80';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${chrome} ${sizes[size]}`}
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
      className={`rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(16,36,58,0.04),0_8px_24px_-14px_rgba(16,36,58,0.09)] transition-all duration-200 hover:border-slate-300/90 hover:shadow-[0_4px_12px_rgba(16,36,58,0.06),0_14px_30px_-14px_rgba(16,36,58,0.12)] ${className}`}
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
  variant?: 'blue' | 'green' | 'amber' | 'red' | 'neutral';
  className?: string;
}) {
  const styles: Record<string, string> = {
    blue: 'bg-[#10243A]/5 text-[#10243A] border-[#10243A]/15',
    green: 'bg-emerald-50 text-[#059669] border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    red: 'bg-red-50 text-[#EF4444] border-red-200',
    neutral: 'bg-slate-100 text-[#64748B] border-slate-200',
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
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#10243A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#0B1B2C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#047857] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#172B3A] shadow-2xs transition-all duration-150 hover:border-slate-300 hover:bg-[#F8FAFC] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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
    <div className="rounded-2xl border border-amber-300/80 bg-amber-50/90 p-5 text-[#172B3A] shadow-xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#F59E0B]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#10243A]">{title}</h3>
            <p className="mt-0.5 text-sm leading-relaxed text-[#64748B]">{message}</p>
          </div>
        </div>
        <Link
          href="/setup"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-[#10243A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0B1B2C]"
        >
          <Wrench className="h-4 w-4 text-[#10B981]" />
          Open Setup Guide
        </Link>
      </div>
    </div>
  );
}
