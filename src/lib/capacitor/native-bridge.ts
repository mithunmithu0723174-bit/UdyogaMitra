'use client';

import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';
import type { SupabaseClient } from '@supabase/supabase-js';

const ACCESS_TOKEN_KEY = 'um_cap_access_token';
const REFRESH_TOKEN_KEY = 'um_cap_refresh_token';

export function isNativeApp(): boolean {
  return typeof window !== 'undefined' && Capacitor.isNativePlatform();
}

export function getNativePlatform(): 'android' | 'ios' | 'web' {
  if (typeof window === 'undefined') return 'web';
  const plat = Capacitor.getPlatform();
  if (plat === 'android' || plat === 'ios') return plat;
  return 'web';
}

export async function savePersistedSessionTokens(
  accessToken: string,
  refreshToken: string
): Promise<void> {
  if (!isNativeApp()) return;
  await Promise.all([
    Preferences.set({ key: ACCESS_TOKEN_KEY, value: accessToken }),
    Preferences.set({ key: REFRESH_TOKEN_KEY, value: refreshToken }),
  ]);
}

export async function readPersistedSessionTokens(): Promise<{
  accessToken: string;
  refreshToken: string;
} | null> {
  if (!isNativeApp()) return null;
  const [acc, ref] = await Promise.all([
    Preferences.get({ key: ACCESS_TOKEN_KEY }),
    Preferences.get({ key: REFRESH_TOKEN_KEY }),
  ]);
  if (acc.value && ref.value) {
    return { accessToken: acc.value, refreshToken: ref.value };
  }
  return null;
}

export async function clearPersistedSessionTokens(): Promise<void> {
  if (!isNativeApp()) return;
  await Promise.all([
    Preferences.remove({ key: ACCESS_TOKEN_KEY }),
    Preferences.remove({ key: REFRESH_TOKEN_KEY }),
  ]);
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  if (url.startsWith('tel:') || url.startsWith('mailto:')) {
    window.location.href = url;
    return;
  }

  if (isNativeApp()) {
    await Browser.open({ url, toolbarColor: '#0D4946' });
    return;
  }

  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function capturePhotoAsFile(filename = 'udyogamitra-photo.jpg'): Promise<File | null> {
  if (!isNativeApp()) return null;

  const photo = await Camera.getPhoto({
    quality: 82,
    width: 1200,
    allowEditing: false,
    resultType: CameraResultType.Base64,
    source: CameraSource.Prompt,
  });

  if (!photo.base64String) return null;
  const binary = atob(photo.base64String);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const mimeType = photo.format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = photo.format === 'png' ? 'png' : 'jpg';
  const resolvedName = filename.replace(/\.\w+$/, `.${ext}`);
  return new File([bytes], resolvedName, { type: mimeType });
}

export async function downloadTextOrCsvFile({
  filename,
  content,
  mimeType = 'text/plain;charset=utf-8',
}: {
  filename: string;
  content: string;
  mimeType?: string;
}): Promise<void> {
  if (isNativeApp()) {
    const written = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: filename,
      url: written.uri,
      dialogTitle: `Save or share ${filename}`,
    });
    return;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadCsvEndpoint(
  endpointUrl: string,
  filename: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isNativeApp()) {
    window.location.assign(endpointUrl);
    return { ok: true };
  }

  const res = await fetch(endpointUrl, { credentials: 'include' });
  if (!res.ok) {
    return { ok: false, error: 'Failed to export file.' };
  }
  const csvText = await res.text();
  await downloadTextOrCsvFile({
    filename,
    content: csvText,
    mimeType: 'text/csv;charset=utf-8',
  });
  return { ok: true };
}

export async function signInWithGoogleHybrid(
  supabase: SupabaseClient
): Promise<{ ok: boolean; error?: string }> {
  const webClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  if (!webClientId) {
    return {
      ok: false,
      error: 'Google Sign-In Client ID (NEXT_PUBLIC_GOOGLE_CLIENT_ID) is not configured yet.',
    };
  }

  if (isNativeApp()) {
    await GoogleSignIn.initialize({ clientId: webClientId });
    const result = await GoogleSignIn.signIn();
    if (!result.idToken) {
      return { ok: false, error: 'Google did not return an authentication token.' };
    }
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: result.idToken,
    });
    if (error || !data.session) {
      return { ok: false, error: error?.message ?? 'Unable to verify Google token with Supabase.' };
    }
    await savePersistedSessionTokens(data.session.access_token, data.session.refresh_token);
    return { ok: true };
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
