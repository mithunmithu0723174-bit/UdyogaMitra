import type { Metadata, Viewport } from 'next';
import React, { Suspense } from 'react';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { NavbarServer } from '@/components/layout/NavbarServer';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { FloatingAssistant } from '@/components/chatbot/FloatingAssistant';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'UdyogaMitra — Connecting Skills With Opportunities',
  description:
    'UdyogaMitra connects daily-wage workers with nearby employment opportunities, helping workers find jobs and employers find the right skills in Kannada, English, and Hindi.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#10243a',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#172B3A]">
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
