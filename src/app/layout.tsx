import type { Metadata, Viewport } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { NavbarServer } from '@/components/layout/NavbarServer';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { FloatingAssistant } from '@/components/chatbot/FloatingAssistant';

export const metadata: Metadata = {
  title: 'UdyogaMitra — Connecting Skills. Creating Opportunities.',
  description:
    'AI-powered local daily-wage job & skill matching portal connecting workers and local employers across India in Kannada, English, and Hindi.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#0f3d7a',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-slate-900">
        <LanguageProvider>
          <Suspense fallback={<Navbar user={{ authenticated: false }} />}>
            <NavbarServer />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
          <FloatingAssistant />
        </LanguageProvider>
      </body>
    </html>
  );
}
