/**
 * The API layer.
 *
 * The important idea here: `response.json()` returns `any`. That `any` is a
 * hole in the type system — it lets unchecked, unshaped data flow into an
 * app that believes it is well-typed. TypeScript will not save you from an
 * API that changes its response.
 *
 * So we VALIDATE at the boundary. Types describe what we EXPECT; the type
 * guard below confirms what we actually GOT.
 */

import type { Apod } from '../types.js';
import { NetworkError, RateLimitError, NotFoundError, ApiError } from './errors.js';

const API_URL = 'https://api.nasa.gov/planetary/apod';
const API_KEY: string = import.meta.env.VITE_NASA_API_KEY ?? 'DEMO_KEY';

/**
 * A TYPE GUARD.
 *
 * The return type `value is Apod` tells the compiler: "if this returns true,
 * you may treat `value` as an Apod." That is how untrusted `unknown` data
 * becomes a trusted, typed value.
 */
function isApod(value: unknown): value is Apod {
  if (typeof value !== 'object' || value === null) return false;

  const v = value as Record<string, unknown>;

  return (
    typeof v['date'] === 'string' &&
    typeof v['title'] === 'string' &&
    typeof v['explanation'] === 'string' &&
    typeof v['url'] === 'string' &&
    (v['media_type'] === 'image' || v['media_type'] === 'video')
  );
}

async function request(url: string): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(url);
  } catch {
    // fetch() only rejects on network failure — NOT on 4xx/5xx.
    throw new NetworkError();
  }

  if (response.ok) return response.json();

  if (response.status === 429) throw new RateLimitError();
  if (response.status === 404) throw new NotFoundError('That picture');

  // NASA sometimes 403s a rate-limited DEMO_KEY instead of 429.
  if (response.status === 403) {
    const body = await response.text().catch(() => '');
    if (body.toLowerCase().includes('rate limit')) throw new RateLimitError();
  }

  throw new ApiError(response.status);
}

function toDateParam(date: Date): string {
  // With noUncheckedIndexedAccess, `split()[0]` is `string | undefined`.
  // The compiler will not let us pretend an array index always exists.
  const iso = date.toISOString().split('T')[0];
  if (iso === undefined) throw new Error('Could not format date');
  return iso;
}

export async function fetchPictures(days: number): Promise<Apod[]> {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - (days - 1));

  const url =
    `${API_URL}?api_key=${API_KEY}` +
    `&start_date=${toDateParam(startDate)}` +
    `&end_date=${toDateParam(endDate)}`;

  const data = await request(url);

  if (!Array.isArray(data)) throw new ApiError(500);

  // Drop anything malformed rather than crashing the whole gallery.
  return data.filter(isApod).reverse();
}

export async function fetchPicture(date: string): Promise<Apod> {
  const data = await request(`${API_URL}?api_key=${API_KEY}&date=${date}`);
  if (!isApod(data)) throw new ApiError(500);
  return data;
}
