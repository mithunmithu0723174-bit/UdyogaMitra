'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { Badge, Card, SecondaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { NotificationItem } from '@/types/domain';

export default function NotificationsPage() {
  const supabase = getSupabaseBrowserClient();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    const res = await fetch('/api/notifications');
    if (res.ok) {
      const data = await res.json();
      setItems(data.notifications ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/notifications')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setItems(data.notifications ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const markAllRead = async () => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAllRead: true }),
    });
    void loadNotifications();
  };

  const markOneRead = async (id: string) => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    void loadNotifications();
  };

  if (!supabase) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <SetupRequiredBanner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Bell className="h-7 w-7 text-[#10243A]" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Notifications & Alerts</h1>
            <p className="text-sm text-slate-600">
              Job alerts, application updates, messages, and platform announcements.
            </p>
          </div>
        </div>
        <SecondaryButton type="button" onClick={markAllRead}>
          <CheckCheck className="h-4 w-4" /> Mark All Read
        </SecondaryButton>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading alerts...</p>
      ) : items.length === 0 ? (
        <Card className="mt-6 p-8 text-center text-sm text-slate-600">
          You have no notifications yet.
        </Card>
      ) : (
        <div className="mt-6 space-y-3">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`flex flex-wrap items-center justify-between gap-4 p-4 ${
                n.is_read ? 'bg-white' : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={n.is_read ? 'neutral' : 'blue'}>
                    {n.is_read ? 'Read' : 'New'}
                  </Badge>
                  <span className="text-xs text-slate-500">
                    {new Date(n.created_at).toLocaleString('en-IN')}
                  </span>
                </div>
                <h2 className="mt-1.5 text-base font-bold text-slate-900">{n.title}</h2>
                <p className="text-sm text-slate-700">{n.message}</p>
              </div>
              <div className="flex items-center gap-2">
                {n.link_url && (
                  <Link
                    href={n.link_url}
                    className="rounded-xl bg-[#10243A] px-3.5 py-2 text-xs font-bold text-white"
                  >
                    Open
                  </Link>
                )}
                {!n.is_read && (
                  <SecondaryButton type="button" onClick={() => void markOneRead(n.id)}>
                    Mark Read
                  </SecondaryButton>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
