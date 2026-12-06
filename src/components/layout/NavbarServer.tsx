import React from 'react';
import { getServerSessionContext } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/layout/Navbar';

export async function NavbarServer() {
  const session = await getServerSessionContext();
  let unread = 0;

  if (session.authenticated && session.userId) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session.userId)
        .eq('is_read', false);
      unread = count ?? 0;
    }
  }

  return (
    <Navbar
      user={{
        authenticated: session.authenticated,
        fullName: session.profile?.full_name ?? null,
        role: session.profile?.role ?? null,
        unreadNotifications: unread,
      }}
    />
  );
}
