import type { Metadata, Viewport } from 'next';
import React, { Suspense } from 'react';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/noto-sans-kannada/400.css';
import '@fontsource/noto-sans-kannada/500.css';
import '@fontsource/noto-sans-kannada/600.css';
import '@fontsource/noto-sans-kannada/700.css';
import './globals.css';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { NavbarServer } from '@/components/layout/NavbarServer';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { FloatingAssistant } from '@/components/chatbot/FloatingAssistant';
import { SplashLogoScreen } from '@/components/ui/LogoLoader';
import { RouteProgressBar } from '@/components/layout/RouteProgressBar';
import { PageTransition } from '@/components/layout/PageTransition';

// Local @fontsource fonts bundled above for offline & cloud build reliability.

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://udyogamitra.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: 'UdyogaMitra — Connecting Skills With Opportunities.',
  description:
    'UdyogaMitra connects daily-wage workers with nearby employment opportunities, helping workers find jobs and employers find the right skills in Kannada, English, and Hindi.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'UdyogaMitra — Connecting Skills With Opportunities.',
    description:
      'AI-powered local daily-wage job & skill matching portal connecting workers and trusted employers across India.',
    url: appUrl,
    siteName: 'UdyogaMitra',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/logo.png',
        width: 1024,
        height: 935,
        alt: 'UdyogaMitra logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UdyogaMitra — Connecting Skills With Opportunities.',
    description:
      'Connecting daily-wage workers with verified nearby jobs in English, Kannada, and Hindi.',
    images: ['/logo.png'],
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#0D4946',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FAF7F0] text-[#0F2928]">
        <LanguageProvider>
          <Suspense fallback={null}>
            <RouteProgressBar />
          </Suspense>
          <SplashLogoScreen />
          <Suspense fallback={<Navbar user={{ authenticated: false }} />}>
            <NavbarServer />
          </Suspense>
          <main className="flex-1">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <FloatingAssistant />
        </LanguageProvider>
      </body>
    </html>
  );
}
