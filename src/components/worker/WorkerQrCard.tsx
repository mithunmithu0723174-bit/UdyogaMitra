'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import QRCode from 'qrcode';
import { Download, QrCode, Share2 } from 'lucide-react';

export function WorkerQrCard({
  fullName,
  shareToken,
  district,
  skills,
  expectedWage,
}: {
  fullName: string;
  shareToken: string;
  district: string;
  skills: string[];
  expectedWage?: number | null;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const sharePath = `/profile/worker/${shareToken}`;

  useEffect(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://udyogamitra.vercel.app';
    QRCode.toDataURL(`${origin}${sharePath}`, { width: 220, margin: 2 })
      .then((url) => setQrDataUrl(url))
      .catch(() => undefined);
  }, [sharePath]);

  const handleCopy = async () => {
    const fullUrl = `${window.location.origin}${sharePath}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSummary = () => {
    const content = [
      'UDYOGAMITRA WORKER PROFILE CARD',
      '================================',
      `Name: ${fullName}`,
      `District: ${district || 'Not specified'}`,
      `Skills: ${skills.join(', ') || 'General'}`,
      `Expected Daily Wage: ${expectedWage ? `Rs. ${expectedWage}/day` : 'Negotiable'}`,
      `Public Profile Link: ${window.location.origin}${sharePath}`,
      '',
      'Note: Private financial details and exact street addresses are intentionally excluded.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `udyogamitra-worker-${shareToken}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-[#E5DFD1] bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-[#0D4946]">
        <QrCode className="h-5 w-5 text-[#138985]" />
        <h3 className="font-heading text-base font-bold text-[#0F2928]">QR Worker Profile Card</h3>
      </div>
      <p className="mt-1 text-xs text-[#526A68]">
        Employers can scan this QR code to view your verified skills & reliability without seeing private financial details.
      </p>

      <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
        {qrDataUrl ? (
          <Image
            src={qrDataUrl}
            alt={`QR code for ${fullName}`}
            width={144}
            height={144}
            className="h-36 w-36 rounded-xl border border-[#E5DFD1] p-1"
          />
        ) : (
          <div className="flex h-36 w-36 items-center justify-center rounded-xl bg-[#FAF7F0] text-xs text-[#526A68]">
            Generating QR...
          </div>
        )}
        <div className="flex flex-1 flex-col gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0D4946] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#093533]"
          >
            <Share2 className="h-4 w-4 text-[#E47B00]" />
            {copied ? 'Link Copied!' : 'Copy Shareable Profile Link'}
          </button>
          <button
            type="button"
            onClick={handleDownloadSummary}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E5DFD1] bg-white px-4 py-2 text-xs font-semibold text-[#0D4946] transition hover:border-[#138985] hover:bg-[#FAF7F0]"
          >
            <Download className="h-4 w-4 text-[#138985]" />
            Download Profile Summary
          </button>
        </div>
      </div>
    </div>
  );
}
