import type { GearItem } from '../types';

export interface GearPhotoResult {
  found: boolean;
  source: 'rakuten' | 'wikimedia' | 'none';
  imageUrl?: string;
  pageUrl?: string;
  attribution?: string;
  license?: string;
  title?: string;
  isSeriesPhoto?: boolean;
  rakutenConfigured?: boolean;
}

const NOT_FOUND_RESULT: GearPhotoResult = { found: false, source: 'none' };
const REQUEST_TIMEOUT_MS = 8000;

const photoCache = new Map<string, GearPhotoResult>();
const inFlightRequests = new Map<string, Promise<GearPhotoResult>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSafeHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function parseGearPhotoResult(raw: unknown): GearPhotoResult | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.found !== 'boolean') return null;

  const source = raw.source;
  if (source !== 'rakuten' && source !== 'wikimedia' && source !== 'none') {
    return null;
  }

  const rakutenConfigured =
    typeof raw.rakutenConfigured === 'boolean' ? raw.rakutenConfigured : undefined;

  if (!raw.found || source === 'none') {
    return {
      found: false,
      source: 'none',
      rakutenConfigured,
    };
  }

  if (!isSafeHttpUrl(raw.imageUrl)) {
    return {
      found: false,
      source: 'none',
      rakutenConfigured,
    };
  }

  return {
    found: true,
    source,
    imageUrl: raw.imageUrl,
    pageUrl: isSafeHttpUrl(raw.pageUrl) ? raw.pageUrl : undefined,
    attribution: asOptionalString(raw.attribution),
    license: asOptionalString(raw.license),
    title: asOptionalString(raw.title),
    isSeriesPhoto: typeof raw.isSeriesPhoto === 'boolean' ? raw.isSeriesPhoto : undefined,
    rakutenConfigured,
  };
}

/**
 * Returns a previously fetched gear photo result from the in-memory cache, if present.
 */
export function getCachedGearPhoto(gearId: string): GearPhotoResult | undefined {
  return photoCache.get(gearId);
}

/**
 * Fetches a real product/reference photo via `/api/gear-photo` with in-memory caching
 * and in-flight request deduplication (safe under React StrictMode double-mounts).
 * Never throws: returns `{ found: false, source: 'none' }` on network/offline/non-JSON errors.
 */
export function fetchGearPhoto(
  gear: Pick<GearItem, 'id' | 'name' | 'brand' | 'category'>,
): Promise<GearPhotoResult> {
  const cached = photoCache.get(gear.id);
  if (cached) {
    return Promise.resolve(cached);
  }

  const pending = inFlightRequests.get(gear.id);
  if (pending) {
    return pending;
  }

  const url =
    `/api/gear-photo?q=${encodeURIComponent(gear.name)}` +
    `&brand=${encodeURIComponent(gear.brand)}` +
    `&category=${encodeURIComponent(gear.category)}`;

  const request = (async (): Promise<GearPhotoResult> => {
    const controller = new AbortController();
    const timeoutId = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!res.ok) {
        return NOT_FOUND_RESULT;
      }

      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.toLowerCase().includes('application/json')) {
        return NOT_FOUND_RESULT;
      }

      const payload: unknown = await res.json();
      const parsed = parseGearPhotoResult(payload);
      if (!parsed) {
        return NOT_FOUND_RESULT;
      }

      photoCache.set(gear.id, parsed);
      return parsed;
    } catch {
      return NOT_FOUND_RESULT;
    } finally {
      globalThis.clearTimeout(timeoutId);
      inFlightRequests.delete(gear.id);
    }
  })();

  inFlightRequests.set(gear.id, request);
  return request;
}
