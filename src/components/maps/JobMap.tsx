'use client';

import React, { useEffect, useRef } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import type { Job } from '@/types/domain';

export function JobMap({
  jobs,
  centerLat = 12.9716,
  centerLng = 77.5946,
  radiusKm,
  heightClass = 'h-[420px]',
}: {
  jobs: Job[];
  centerLat?: number;
  centerLng?: number;
  radiusKm?: number;
  heightClass?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();

  useEffect(() => {
    let isMounted = true;
    let mapInstance: { remove: () => void } | null = null;

    async function initMap() {
      if (!containerRef.current) return;
      const L = (await import('leaflet')).default;

      if (!isMounted || !containerRef.current) return;

      // Ensure Leaflet stylesheet is loaded dynamically in browser
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      const validJobs = jobs.filter(
        (j) => typeof j.latitude === 'number' && typeof j.longitude === 'number'
      );

      const startLat = validJobs[0]?.latitude ?? centerLat;
      const startLng = validJobs[0]?.longitude ?? centerLng;

      const map = L.map(containerRef.current).setView([startLat, startLng], 10);
      mapInstance = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      if (radiusKm && radiusKm > 0) {
        L.circle([centerLat, centerLng], {
          radius: radiusKm * 1000,
          color: '#10243A',
          fillColor: '#10B981',
          fillOpacity: 0.08,
          weight: 1.5,
        }).addTo(map);
      }

      validJobs.forEach((job) => {
        const marker = L.circleMarker([job.latitude!, job.longitude!], {
          radius: job.is_emergency ? 10 : 8,
          fillColor: job.is_emergency ? '#EF4444' : '#059669',
          color: '#FFFFFF',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.92,
        }).addTo(map);

        const safeTitle = job.title.replace(/[<>&"]/g, '');
        const safeLocation = job.work_location.replace(/[<>&"]/g, '');
        marker.bindPopup(
          `<div style="min-width:180px;font-family:sans-serif">
             <strong style="color:#10243A;font-size:13px">${safeTitle}</strong><br/>
             <span style="font-size:12px;color:#64748B">${safeLocation}</span><br/>
             <strong style="color:#059669;font-size:12px">₹${job.daily_wage_min} - ₹${job.daily_wage_max}/day</strong><br/>
             <a href="/jobs/${job.id}" style="display:inline-block;margin-top:6px;color:#10243A;font-weight:700;font-size:12px">Apply / View Job →</a>
           </div>`
        );
      });
    }

    void initMap();
    return () => {
      isMounted = false;
      if (mapInstance) mapInstance.remove();
    };
  }, [jobs, centerLat, centerLng, radiusKm]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#172B3A]">
          <MapPin className="h-4 w-4 text-[#059669]" />
          <span>
            Interactive OpenStreetMap Job Discovery ({jobs.filter((j) => j.latitude != null).length} pinned jobs)
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 font-medium text-[#059669]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" /> Standard
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#EF4444]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" /> Urgent / Today
          </span>
          {googleMapsKey && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${centerLat},${centerLng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#10243A] hover:underline"
            >
              Google Maps <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
      <div ref={containerRef} className={`w-full ${heightClass}`} />
    </div>
  );
}
