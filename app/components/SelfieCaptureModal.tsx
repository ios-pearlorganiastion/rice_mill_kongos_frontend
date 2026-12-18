'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, LocateFixed, RefreshCw, RotateCcw, X } from 'lucide-react';
import { captureSelfieBlob, getCurrentGPS, type GpsFix } from '../../lib/attendanceCapture';
import { ModalPortal } from './ModalPortal';

interface Props {
  mode: 'in' | 'out';
  busy: boolean;
  /** Error coming back from the punch API (shown inside the modal). */
  error?: string | null;
  /** Extra line, e.g. working hours so far on punch out. */
  note?: string;
  onClose: () => void;
  onSubmit: (selfie: Blob, gps: GpsFix) => void | Promise<void>;
  /** Optional JSON punch (no selfie) offered only when the camera is unavailable. */
  onFallback?: () => void | Promise<void>;
}

export default function SelfieCaptureModal({ mode, busy, error, note, onClose, onSubmit, onFallback }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mounted = useRef(true);

  const [camState, setCamState] = useState<'starting' | 'ready' | 'error'>('starting');
  const [camError, setCamError] = useState<string | null>(null);
  const [gps, setGps] = useState<GpsFix | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(true);
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    setCamState('starting');
    setCamError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera is not available. Open the app over HTTPS in a supported browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        await v.play().catch(() => undefined);
      }
      setCamState('ready');
    } catch (err) {
      if (!mounted.current) return;
      const name = (err as { name?: string })?.name;
      setCamError(
        name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access and retry.'
          : err instanceof Error
            ? err.message
            : 'Unable to start the camera.',
      );
      setCamState('error');
    }
  }, []);

  const refreshGps = useCallback(async () => {
    setGpsLoading(true);
    setGpsError(null);
    try {
      const fix = await getCurrentGPS();
      if (mounted.current) setGps(fix);
    } catch (err) {
      if (mounted.current) setGpsError(err instanceof Error ? err.message : 'Unable to read GPS.');
    } finally {
      if (mounted.current) setGpsLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const timer = window.setTimeout(() => {
      void startCamera();
      void refreshGps();
    }, 0);
    return () => {
      mounted.current = false;
      window.clearTimeout(timer);
      stopCamera();
    };
  }, [startCamera, refreshGps, stopCamera]);

  useEffect(() => {
    return () => {
      if (shot) URL.revokeObjectURL(shot.url);
    };
  }, [shot]);

  const capture = async () => {
    const v = videoRef.current;
    if (!v) return;
    setLocalError(null);
    try {
      const blob = await captureSelfieBlob(v);
      stopCamera();
      setShot({ blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Selfie capture failed.');
    }
  };

  const retake = () => {
    setShot(null);
    setLocalError(null);
    void startCamera();
  };

  const submit = () => {
    if (!shot || !gps) return;
    void onSubmit(shot.blob, gps);
  };

  const title = mode === 'in' ? 'Punch In — take a selfie' : 'Punch Out — take an exit selfie';
  const shownError = error || localError;

  return (
    <ModalPortal onClose={busy ? undefined : onClose}>
      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/70 p-4" role="dialog" aria-modal="true">
        <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          {note && <p className="text-xs text-slate-600 dark:text-slate-300">{note}</p>}

          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-900">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full -scale-x-100 object-cover ${shot ? 'hidden' : ''}`}
            />
            {shot && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shot.url} alt="Selfie preview" className="h-full w-full -scale-x-100 object-cover" />
            )}
            {camState === 'starting' && !shot && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-300">
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Starting camera…
              </div>
            )}
            {camState === 'error' && !shot && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-xs text-rose-200">
                <AlertCircle className="h-5 w-5" />
                {camError}
                <button type="button" onClick={() => void startCamera()} className="rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20 cursor-pointer">
                  Retry camera
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <LocateFixed className={`h-4 w-4 ${gps ? 'text-emerald-500' : gpsError ? 'text-rose-500' : 'animate-pulse text-slate-400'}`} />
              {gpsLoading
                ? 'Getting live GPS…'
                : gps
                  ? `GPS locked${gps.accuracy != null ? ` (±${Math.round(gps.accuracy)} m)` : ''}`
                  : gpsError || 'GPS unavailable'}
            </span>
            {!gpsLoading && (
              <button type="button" onClick={() => void refreshGps()} className="font-semibold text-teal-600 hover:underline cursor-pointer">
                {gps ? 'Refresh' : 'Retry'}
              </button>
            )}
          </div>

          {shownError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{shownError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {onFallback && camState === 'error' && (
              <button
                type="button"
                onClick={() => void onFallback()}
                disabled={busy}
                className="mr-auto text-[11px] font-semibold text-slate-500 underline hover:text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                Continue without selfie
              </button>
            )}
            {!shot ? (
              <button
                type="button"
                onClick={() => void capture()}
                disabled={camState !== 'ready' || busy}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 cursor-pointer"
              >
                <Camera className="h-4 w-4" /> Capture
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={retake}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retake
                </button>
                <button
                  type="button"
                  onClick={submit}
                  disabled={busy || !gps}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer ${
                    mode === 'in' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {busy && <RefreshCw className="h-4 w-4 animate-spin" />}
                  {busy ? 'Uploading…' : mode === 'in' ? 'Confirm Punch In' : 'Confirm Punch Out'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
