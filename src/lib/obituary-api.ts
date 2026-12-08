import type { Obituary, ObituaryResponse } from './obituaries';

const DEFAULT_API = 'https://api-obits.fairviewoklibrary.org';
const API_TIMEOUT_MS = 20000;
export const isRecordId = (id: string) => /^(archive-\d{1,12}|notice-[a-f0-9]{16})$/.test(id);

export function obituaryApiUrl(path: string, params?: URLSearchParams): URL {
  // Next.js inlines this public origin at build time. No credentials belong here.
  const base = (process.env.NEXT_PUBLIC_OBITUARY_API_URL || DEFAULT_API).trim();
  const origin = new URL(base);
  if (!['https:', 'http:'].includes(origin.protocol) || origin.username || origin.password ||
      origin.pathname !== '/' || origin.search || origin.hash) {
    throw new Error('The obituary API address is not configured correctly.');
  }
  const endpoint = new URL(path, origin);
  if (params) endpoint.search = params.toString();
  return endpoint;
}

export class ObituaryApiError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

async function requestJson(url: URL, signal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, API_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET', headers: { Accept: 'application/json' },
      credentials: 'omit', signal: controller.signal,
    });
    // Preserve meaningful HTTP errors even when a gateway returns non-JSON.
    const body: unknown = await response.json().catch(error => {
      if (controller.signal.aborted) throw error;
      return null;
    });
    if (!response.ok) {
      const message = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
        ? body.message : response.status === 429 ? 'Too many requests. Please try again shortly.' : 'The obituary collection is temporarily unavailable. Please try again shortly.';
      throw new ObituaryApiError(message, response.status);
    }
    return body;
  } catch (error) {
    if (signal?.aborted || error instanceof ObituaryApiError) throw error;
    throw new Error(controller.signal.aborted ? 'The request timed out. Please try again.' : 'Unable to connect to the obituary collection. Please try again shortly.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

function isObituary(value: unknown): value is Obituary {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<Obituary>;
  return typeof record.id === 'string' && isRecordId(record.id) && typeof record.person === 'string' && (record.source === 'db' || record.source === 'url');
}

export async function searchObituaries(params: URLSearchParams, signal?: AbortSignal): Promise<ObituaryResponse> {
  const body = await requestJson(obituaryApiUrl('/obituary/search', params), signal) as Partial<ObituaryResponse> | null;
  if (!body || typeof body.total !== 'number' || !Array.isArray(body.results) || !body.results.every(isObituary)) {
    throw new Error('The obituary collection returned an unexpected response. Please try again shortly.');
  }
  return body as ObituaryResponse;
}

export async function getObituary(id: string, signal?: AbortSignal): Promise<Obituary | null> {
  if (!isRecordId(id)) return null;
  try {
    const body = await requestJson(obituaryApiUrl(`/obituary/${encodeURIComponent(id)}`), signal) as { record?: unknown } | null;
    if (!isObituary(body?.record) || body.record.id !== id) throw new Error('The obituary record returned an unexpected response.');
    return body.record;
  } catch (error) {
    if (error instanceof ObituaryApiError && error.status === 404) return null;
    throw error;
  }
}
