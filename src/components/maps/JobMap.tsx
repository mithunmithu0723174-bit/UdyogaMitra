'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import type { Job } from '@/types/domain';

export function buildGoogleMapsDirectionsUrl(
  lat?: number | null,
  lng?: number | null,
  fallbackQuery?: string
): string {
  if (typeof lat === 'number' && typeof lng === 'number') {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  const encoded = encodeURIComponent(fallbackQuery?.trim() || 'Karnataka, India');
  return `https://www.google.com/maps/search/?api=1&query=${encoded}`;
}

interface GoogleMapsGlobal {
  maps?: {
    Map: new (
      el: HTMLElement,
      opts: Record<string, unknown>
    ) => {
      fitBounds: (bounds: unknown) => void;
      setCenter: (pos: { lat: number; lng: number }) => void;
      addListener: (event: string, handler: (e: { latLng?: { lat: () => number; lng: () => number } }) => void) => void;
    };
    Marker: new (opts: Record<string, unknown>) => {
      addListener: (event: string, handler: () => void) => void;
      setPosition: (pos: { lat: number; lng: number }) => void;
      setMap: (map: unknown | null) => void;
    };
    InfoWindow: new (opts?: Record<string, unknown>) => {
      setContent: (html: string) => void;
      open: (map: unknown, anchor: unknown) => void;
    };
    Circle: new (opts: Record<string, unknown>) => unknown;
    LatLngBounds: new () => {
      extend: (pos: { lat: number; lng: number }) => void;
    };
    SymbolPath?: { CIRCLE: number };
  };
}

let googleMapsLoaderPromise: Promise<boolean> | null = null;

function loadGoogleMapsSdk(apiKey: string): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  const win = window as unknown as { google?: GoogleMapsGlobal };
  if (win.google?.maps) return Promise.resolve(true);

  if (googleMapsLoaderPromise) return googleMapsLoaderPromise;

  googleMapsLoaderPromise = new Promise<boolean>((resolve) => {
    const existing = document.getElementById('um-google-maps-sdk');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(win.google?.maps)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.id = 'um-google-maps-sdk';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(win.google?.maps));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return googleMapsLoaderPromise;
}

const GOOGLE_WARM_TEAL_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#f7f4ec' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#0f2928' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#ffffff' }] },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#ffffff' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#f5d29c' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#c4e7e5' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#dcedeb' }],
  },
];

export function JobMap({
  jobs,
  centerLat = 12.9716,
  centerLng = 77.5946,
  radiusKm,
  heightClass = 'h-[420px]',
  interactivePicker = false,
  pickedCoords,
  onPickLocation,
}: {
  jobs: Job[];
  centerLat?: number;
  centerLng?: number;
  radiusKm?: number;
  heightClass?: string;
  interactivePicker?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickLocation?: (coords: { lat: number; lng: number }) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  const [engineMode, setEngineMode] = useState<'google_maps' | 'openstreetmap'>(
    googleMapsKey ? 'google_maps' : 'openstreetmap'
  );

  useEffect(() => {
    let isMounted = true;
    let leafletMapInstance: { remove: () => void } | null = null;

    async function initMap() {
      if (!containerRef.current) return;

      const validJobs = jobs.filter(
        (j) => typeof j.latitude === 'number' && typeof j.longitude === 'number'
      );
      const startLat = pickedCoords?.lat ?? validJobs[0]?.latitude ?? centerLat;
      const startLng = pickedCoords?.lng ?? validJobs[0]?.longitude ?? centerLng;

      if (googleMapsKey) {
        const loaded = await loadGoogleMapsSdk(googleMapsKey);
        const win = window as unknown as { google?: GoogleMapsGlobal };
        const gmaps = win.google?.maps;

        if (loaded && gmaps && isMounted && containerRef.current) {
          setEngineMode('google_maps');
          containerRef.current.innerHTML = '';

          const map = new gmaps.Map(containerRef.current, {
            center: { lat: startLat, lng: startLng },
            zoom: interactivePicker ? 13 : validJobs.length > 1 ? 11 : 13,
            styles: GOOGLE_WARM_TEAL_STYLES,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
          });

          const infoWindow = new gmaps.InfoWindow();

          if (radiusKm && radiusKm > 0) {
            new gmaps.Circle({
              strokeColor: '#0D4946',
              strokeOpacity: 0.75,
              strokeWeight: 1.5,
              fillColor: '#138985',
              fillOpacity: 0.1,
              map,
              center: { lat: centerLat, lng: centerLng },
              radius: radiusKm * 1000,
            });
          }

          if (interactivePicker && onPickLocation) {
            let pickerMarker = pickedCoords
              ? new gmaps.Marker({
                  position: pickedCoords,
                  map,
                  title: 'Selected Work Site',
                })
              : null;

            map.addListener('click', (e) => {
              if (!e.latLng) return;
              const lat = Number(e.latLng.lat().toFixed(6));
              const lng = Number(e.latLng.lng().toFixed(6));
              if (!pickerMarker) {
                pickerMarker = new gmaps.Marker({
                  position: { lat, lng },
                  map,
                  title: 'Selected Work Site',
                });
              } else {
                pickerMarker.setPosition({ lat, lng });
              }
              onPickLocation({ lat, lng });
            });
          }

          if (validJobs.length > 1 && !pickedCoords) {
            const bounds = new gmaps.LatLngBounds();
            validJobs.forEach((j) =>
              bounds.extend({ lat: j.latitude!, lng: j.longitude! })
            );
            map.fitBounds(bounds);
          }

          validJobs.forEach((job) => {
            const markerColor = job.is_emergency ? '#E47B00' : '#138985';
            const marker = new gmaps.Marker({
              position: { lat: job.latitude!, lng: job.longitude! },
              map,
              title: job.title,
              icon: gmaps.SymbolPath
                ? {
                    path: gmaps.SymbolPath.CIRCLE,
                    scale: job.is_emergency ? 10 : 8.5,
                    fillColor: markerColor,
                    fillOpacity: 0.96,
                    strokeColor: '#FFFFFF',
                    strokeWeight: 2.2,
                  }
                : undefined,
            });

            const safeTitle = job.title.replace(/[<>&"]/g, '');
            const safeLocation = job.work_location.replace(/[<>&"]/g, '');
            const dirUrl = buildGoogleMapsDirectionsUrl(
              job.latitude,
              job.longitude,
              job.work_location
            );

            marker.addListener('click', () => {
              infoWindow.setContent(
                `<div style="min-width:205px;font-family:Inter,sans-serif;padding:2px">
                  <strong style="color:#0D4946;font-size:13px">${safeTitle}</strong><br/>
                  <span style="font-size:12px;color:#526A68">${safeLocation}</span><br/>
                  <strong style="color:#E47B00;font-size:12px">₹${job.daily_wage_min} - ₹${job.daily_wage_max}/day</strong>
                  <div style="margin-top:8px;display:flex;gap:10px;align-items:center">
                    <a href="/jobs/${job.id}" style="color:#0D4946;font-weight:700;font-size:12px;text-decoration:none">View Job →</a>
                    <a href="${dirUrl}" target="_blank" rel="noreferrer" style="color:#138985;font-weight:700;font-size:11px;text-decoration:none">Directions ↗</a>
                  </div>
                </div>`
              );
              infoWindow.open(map, marker);
            });
          });
          return;
        }
      }

      // OpenStreetMap + Leaflet automatic fallback
      setEngineMode('openstreetmap');
      const L = (await import('leaflet')).default;
      if (!isMounted || !containerRef.current) return;

      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      const map = L.map(containerRef.current).setView(
        [startLat, startLng],
        interactivePicker ? 12 : 10
      );
      leafletMapInstance = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      if (radiusKm && radiusKm > 0) {
        L.circle([centerLat, centerLng], {
          radius: radiusKm * 1000,
          color: '#0D4946',
          fillColor: '#138985',
          fillOpacity: 0.1,
          weight: 1.5,
        }).addTo(map);
      }

      if (interactivePicker && onPickLocation) {
        let pickerMarker = pickedCoords
          ? L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
              radius: 10,
              fillColor: '#E47B00',
              color: '#0D4946',
              weight: 2.5,
              fillOpacity: 0.95,
            }).addTo(map)
          : null;

        map.on('click', (e: { latlng: { lat: number; lng: number } }) => {
          const lat = Number(e.latlng.lat.toFixed(6));
          const lng = Number(e.latlng.lng.toFixed(6));
          if (!pickerMarker) {
            pickerMarker = L.circleMarker([lat, lng], {
              radius: 10,
              fillColor: '#E47B00',
              color: '#0D4946',
              weight: 2.5,
              fillOpacity: 0.95,
            }).addTo(map);
          } else {
            pickerMarker.setLatLng([lat, lng]);
          }
          onPickLocation({ lat, lng });
        });
      }

      validJobs.forEach((job) => {
        const marker = L.circleMarker([job.latitude!, job.longitude!], {
          radius: job.is_emergency ? 10 : 8.5,
          fillColor: job.is_emergency ? '#E47B00' : '#138985',
          color: '#FFFFFF',
          weight: 2.2,
          opacity: 1,
          fillOpacity: 0.95,
        }).addTo(map);

        const safeTitle = job.title.replace(/[<>&"]/g, '');
        const safeLocation = job.work_location.replace(/[<>&"]/g, '');
        const dirUrl = buildGoogleMapsDirectionsUrl(
          job.latitude,
          job.longitude,
          job.work_location
        );
        marker.bindPopup(
          `<div style="min-width:195px;font-family:Inter,sans-serif">
             <strong style="color:#0D4946;font-size:13px">${safeTitle}</strong><br/>
             <span style="font-size:12px;color:#526A68">${safeLocation}</span><br/>
             <strong style="color:#E47B00;font-size:12px">₹${job.daily_wage_min} - ₹${job.daily_wage_max}/day</strong><br/>
             <div style="margin-top:6px;display:flex;gap:10px;align-items:center">
               <a href="/jobs/${job.id}" style="color:#0D4946;font-weight:700;font-size:12px">View Job →</a>
               <a href="${dirUrl}" target="_blank" rel="noreferrer" style="color:#138985;font-weight:700;font-size:11px">Google Maps ↗</a>
             </div>
           </div>`
        );
      });
    }

    void initMap();
    return () => {
      isMounted = false;
      if (leafletMapInstance) leafletMapInstance.remove();
    };
  }, [jobs, centerLat, centerLng, radiusKm, googleMapsKey, interactivePicker, pickedCoords, onPickLocation]);

  const primaryAnchor = jobs.find(
    (j) => typeof j.latitude === 'number' && typeof j.longitude === 'number'
  );
  const googleMapsAreaUrl = buildGoogleMapsDirectionsUrl(
    pickedCoords?.lat ?? primaryAnchor?.latitude ?? centerLat,
    pickedCoords?.lng ?? primaryAnchor?.longitude ?? centerLng,
    primaryAnchor?.work_location
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5DFD1] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD1] bg-[#FAF7F0] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#0F2928]">
          <MapPin className="h-4 w-4 text-[#138985]" />
          <span>
            {interactivePicker
              ? 'Click anywhere on map to pin exact work location'
              : engineMode === 'google_maps'
              ? `Google Maps Job Discovery (${jobs.filter((j) => j.latitude != null).length} pinned jobs)`
              : `Interactive Job Map (${jobs.filter((j) => j.latitude != null).length} pinned jobs • Google Maps Integrated)`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1 font-medium text-[#0D4946]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#138985]" /> Standard
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#B85F00]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E47B00]" /> Urgent
          </span>
          <a
            href={googleMapsAreaUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[#138985]/30 bg-white px-2.5 py-1 font-bold text-[#0D4946] transition hover:border-[#138985] hover:bg-[#138985]/10"
          >
            <Navigation className="h-3 w-3 text-[#E47B00]" />
            Open in Google Maps
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
      <div ref={containerRef} className={`w-full bg-[#FAF7F0] ${heightClass}`} />
    </div>
  );
}
