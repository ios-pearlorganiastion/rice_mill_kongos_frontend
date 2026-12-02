/** Browser helpers for selfie + live GPS attendance. */

export interface GpsFix {
  latitude: number;
  longitude: number;
  accuracy: number | null;
}

const MAX_BYTES = 2 * 1024 * 1024; // backend limit: "Image not more than 2 MB"

export function getCurrentGPS(): Promise<GpsFix> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? null,
        }),
      (err) => {
        if (err.code === 1) reject(new Error('Location permission denied. Please enable Location access and retry.'));
        else if (err.code === 3) reject(new Error('Getting your location timed out. Move to an open area and retry.'));
        else reject(new Error('Unable to read your GPS location. Please retry.'));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Selfie capture failed. Please retry.'))), 'image/jpeg', quality),
  );
}

/** Draws the current video frame and returns a JPEG <= 2 MB (quality / size is reduced if needed). */
export async function captureSelfieBlob(video: HTMLVideoElement): Promise<Blob> {
  const srcW = video.videoWidth || 640;
  const srcH = video.videoHeight || 480;
  let scale = srcW > 1280 ? 1280 / srcW : 1;
  let blob: Blob | null = null;

  for (const quality of [0.85, 0.8, 0.65, 0.5]) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(srcW * scale);
    canvas.height = Math.round(srcH * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Selfie capture is not supported in this browser.');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    blob = await toBlob(canvas, quality);
    if (blob.size <= MAX_BYTES) return blob;
    scale *= 0.75;
  }
  if (!blob || blob.size > MAX_BYTES) throw new Error('Selfie is larger than 2 MB. Please retake it.');
  return blob;
}

export function buildMapsUrl(lat?: number | null, lng?: number | null): string | null {
  if (lat == null || lng == null) return null;
  return `https://maps.google.com/?q=${lat},${lng}`;
}
