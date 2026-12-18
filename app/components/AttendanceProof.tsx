'use client';

import React, { useState } from 'react';
import { MapPin, X, Camera } from 'lucide-react';
import { buildMapsUrl } from '../../lib/attendanceCapture';
import type { AttendanceLocation } from '../../services/attendanceService';
import { ModalPortal } from './ModalPortal';

interface ProofSource {
  punch_in_location?: AttendanceLocation | null;
  punch_out_location?: AttendanceLocation | null;
  punch_in_google_maps_url?: string | null;
  punch_out_google_maps_url?: string | null;
  google_maps_url?: string | null;
}

/** Best available Google Maps link for a punch (API url, then lat/lng fallback). */
export function resolveMapUrl(rec: ProofSource, kind: 'in' | 'out'): string | null {
  const loc = kind === 'in' ? rec.punch_in_location : rec.punch_out_location;
  const direct = kind === 'in' ? rec.punch_in_google_maps_url : rec.punch_out_google_maps_url;
  return (
    loc?.google_maps_url ||
    direct ||
    buildMapsUrl(loc?.latitude, loc?.longitude) ||
    (kind === 'in' ? rec.google_maps_url ?? null : null)
  );
}

/** Small clickable selfie thumbnail with a full-size lightbox. Renders "—" when no selfie exists. */
export function SelfieThumb({ url, label }: { url?: string | null; label: string }) {
  const [open, setOpen] = useState(false);
  if (!url) return <span className="text-slate-400">—</span>;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={`View ${label} selfie`}
        className="group relative block h-9 w-9 cursor-pointer overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={`${label} selfie`} loading="lazy" className="h-full w-full object-cover" />
        <span className="absolute inset-0 hidden items-center justify-center bg-black/40 text-white group-hover:flex">
          <Camera className="h-3.5 w-3.5" />
        </span>
      </button>
      {open && (
        <ModalPortal onClose={() => setOpen(false)}>
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/80 p-4" onClick={() => setOpen(false)}>
            <div className="relative max-h-full max-w-md" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="absolute -right-2 -top-2 rounded-full bg-white p-1.5 text-slate-700 shadow cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`${label} selfie`} className="max-h-[85vh] rounded-2xl bg-white object-contain" />
              <p className="mt-2 text-center text-xs font-semibold text-white">{label} selfie</p>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}

export function MapLink({ url, label = 'Map' }: { url?: string | null; label?: string }) {
  if (!url) return <span className="text-slate-400">—</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:underline dark:text-teal-400"
    >
      <MapPin className="h-3 w-3" /> {label}
    </a>
  );
}
