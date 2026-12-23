import crypto from 'node:crypto';
import exifr from 'exifr';
import type { ExifFindings, GpsCoordinates } from '../types.ts';

const EDITING_SOFTWARE_SIGNATURES = [
  'photoshop',
  'lightroom',
  'gimp',
  'affinity',
  'canva',
  'snapseed',
  'picsart',
  'midjourney',
  'stable diffusion',
  'dall-e',
  'firefly',
  'imagemagick',
  'pixelmator',
  'capture one',
  'darktable',
  'meitu',
  'faceapp',
];

function readBinaryDimensions(buffer: Buffer, mimeType: string): { width: number | null; height: number | null } {
  try {
    // PNG: width at 16..20, height at 20..24 (big endian)
    if (mimeType === 'image/png' && buffer.length >= 24) {
      return {
        width: buffer.readUInt32BE(16),
        height: buffer.readUInt32BE(20),
      };
    }

    // JPEG: scan SOF markers
    if ((mimeType === 'image/jpeg' || mimeType === 'image/jpg') && buffer.length > 4) {
      let offset = 2;
      while (offset < buffer.length - 8) {
        if (buffer[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = buffer[offset + 1];
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2;
          continue;
        }
        if (marker === 0xd9 || marker === 0xda) break;
        const length = buffer.readUInt16BE(offset + 2);
        if (length < 2) break;
        // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
        if (
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf)
        ) {
          if (offset + 9 <= buffer.length) {
            return {
              height: buffer.readUInt16BE(offset + 5),
              width: buffer.readUInt16BE(offset + 7),
            };
          }
          break;
        }
        offset += 2 + length;
      }
    }

    // WebP: VP8X / VP8 / VP8L
    if (mimeType === 'image/webp' && buffer.length >= 30) {
      const chunkType = buffer.subarray(12, 16).toString('ascii');
      if (chunkType === 'VP8X' && buffer.length >= 30) {
        const width = 1 + buffer.readUIntLE(24, 3);
        const height = 1 + buffer.readUIntLE(27, 3);
        return { width, height };
      }
      if (chunkType === 'VP8L' && buffer.length >= 25) {
        const b = buffer.readUInt32LE(21);
        const width = (b & 0x3fff) + 1;
        const height = ((b >> 14) & 0x3fff) + 1;
        return { width, height };
      }
      if (chunkType === 'VP8 ' && buffer.length >= 30) {
        const width = buffer.readUInt16LE(26) & 0x3fff;
        const height = buffer.readUInt16LE(28) & 0x3fff;
        return { width, height };
      }
    }
  } catch {
    // Safe fallback when image headers are unusual.
  }
  return { width: null, height: null };
}

function formatDateParts(dateVal: unknown): { date: string | null; time: string | null; iso: string | null } {
  if (!dateVal) return { date: null, time: null, iso: null };
  let parsed: Date | null = null;
  if (dateVal instanceof Date && !Number.isNaN(dateVal.getTime())) {
    parsed = dateVal;
  } else if (typeof dateVal === 'string') {
    // Handle EXIF format "YYYY:MM:DD HH:MM:SS"
    const normalized = dateVal.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
    const candidate = new Date(normalized);
    if (!Number.isNaN(candidate.getTime())) {
      parsed = candidate;
    }
  }
  if (!parsed) return { date: null, time: null, iso: null };
  const iso = parsed.toISOString();
  return {
    date: iso.slice(0, 10),
    time: iso.slice(11, 19) + ' UTC',
    iso,
  };
}

async function reverseGeocode(lat: number, lon: number): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat.toFixed(6)
    )}&lon=${encodeURIComponent(lon.toFixed(6))}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'VeritasAI-ImageVerification/1.0',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function extractExifMetadata(buffer: Buffer, mimeType: string): Promise<ExifFindings> {
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const dims = readBinaryDimensions(buffer, mimeType);
  const warnings: string[] = [];

  let raw: Record<string, unknown> | null = null;
  try {
    raw = (await exifr.parse(buffer, {
      tiff: true,
      exif: true,
      gps: true,
      iptc: true,
      xmp: true,
    })) as Record<string, unknown> | null;
  } catch {
    warnings.push('EXIF container could not be parsed; file may have stripped or non-standard metadata.');
  }

  const formatLabel = mimeType.replace('image/', '').toUpperCase();

  if (!raw || Object.keys(raw).length === 0) {
    warnings.push('No EXIF camera metadata embedded. Social media platforms and screenshots routinely strip EXIF data.');
    return {
      present: false,
      captureDate: null,
      captureTime: null,
      captureTimestampIso: null,
      cameraMake: null,
      cameraModel: null,
      lensModel: null,
      software: null,
      editingSoftwareDetected: false,
      gps: null,
      orientation: null,
      imageWidth: dims.width,
      imageHeight: dims.height,
      imageFormat: formatLabel,
      colorSpace: null,
      sha256,
      warnings,
    };
  }

  const dateInfo = formatDateParts(raw.DateTimeOriginal || raw.CreateDate || raw.ModifyDate);
  const software = typeof raw.Software === 'string' ? raw.Software.trim() : null;
  const editingSoftwareDetected = Boolean(
    software && EDITING_SOFTWARE_SIGNATURES.some((sig) => software.toLowerCase().includes(sig))
  );

  if (editingSoftwareDetected && software) {
    warnings.push(`Editing or generative software signature detected in metadata: "${software}".`);
  }

  let gps: GpsCoordinates | null = null;
  const lat = typeof raw.latitude === 'number' ? raw.latitude : null;
  const lon = typeof raw.longitude === 'number' ? raw.longitude : null;
  if (lat !== null && lon !== null && Number.isFinite(lat) && Number.isFinite(lon)) {
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      const place = await reverseGeocode(lat, lon);
      gps = {
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lon.toFixed(6)),
        altitude: typeof raw.GPSAltitude === 'number' ? Number(raw.GPSAltitude.toFixed(1)) : null,
        reverseGeocodedLocation: place,
      };
    } else {
      warnings.push('Embedded GPS coordinates are out of valid latitude/longitude bounds.');
    }
  }

  if (dateInfo.iso && new Date(dateInfo.iso).getTime() > Date.now() + 24 * 60 * 60 * 1000) {
    warnings.push('EXIF capture timestamp is set in the future, indicating a misconfigured clock or edited metadata.');
  }

  const width = dims.width ?? (typeof raw.ExifImageWidth === 'number' ? raw.ExifImageWidth : null);
  const height = dims.height ?? (typeof raw.ExifImageHeight === 'number' ? raw.ExifImageHeight : null);
  const make = typeof raw.Make === 'string' ? raw.Make.trim() : null;
  const model = typeof raw.Model === 'string' ? raw.Model.trim() : null;
  const lensModel = typeof raw.LensModel === 'string' ? raw.LensModel.trim() : null;
  const colorSpace =
    raw.ColorSpace !== undefined ? String(raw.ColorSpace) : null;

  return {
    present: Boolean(dateInfo.date || make || model || software || gps),
    captureDate: dateInfo.date,
    captureTime: dateInfo.time,
    captureTimestampIso: dateInfo.iso,
    cameraMake: make,
    cameraModel: model,
    lensModel,
    software,
    editingSoftwareDetected,
    gps,
    orientation:
      typeof raw.Orientation === 'string' || typeof raw.Orientation === 'number'
        ? raw.Orientation
        : null,
    imageWidth: width,
    imageHeight: height,
    imageFormat: formatLabel,
    colorSpace,
    sha256,
    warnings,
  };
}
