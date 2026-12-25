// The API layer.
//
// The important idea: `response.json()` returns `any`. That `any` is a HOLE in
// the type system — it lets unchecked, unshaped data flow into an app that
// believes it is well-typed. Types describe what we EXPECT; they do NOT check
// what we GOT. TypeScript will not save you from an API that changes.
//
// So we VALIDATE at the boundary. The type guard below confirms what we got.

import type { Apod } from '../types.js';
import { NetworkError, RateLimitError, NotFoundError, ApiError } from './errors.js';
import { toText } from './utils.js';

const API_URL = import.meta.env.VITE_API_URL;      // from .env

/** The fields we use from NASA's answer. All of them are strings. */
interface NasaItem {
  date: string;
  title: string;
  explanation: string;
  copyright: string;
  media_type: string;
  url: string;
  hdurl: string;
  basic_html: string;
}

const NASA_FIELDS = [
  'date', 'title', 'explanation', 'copyright', 'media_type', 'url', 'hdurl', 'basic_html',
];

/**
 * A TYPE GUARD. The return type `value is NasaItem` tells the compiler: "if this
 * returns true, you may treat `value` as a NasaItem." That is how untrusted
 * `unknown` data becomes a trusted, typed value.
 */
function isNasaItem(value: unknown): value is NasaItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return NASA_FIELDS.every((field) => typeof item[field] === 'string');
}

// request() returns Promise<unknown> — NOT Promise<any>. The caller is FORCED
// to validate before it can use the result as anything.
async function request(url: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new NetworkError();        // fetch only rejects on a network failure
  }
  if (response.ok) return response.json();
  if (response.status === 429) throw new RateLimitError();
  if (response.status === 404) throw new NotFoundError('That picture');
  throw new ApiError(response.status);
}

/** NASA's answer → OUR picture (lesson 11). Still the only place that knows NASA's fields. */
function toPicture(item: NasaItem): Apod {
  const copyright = toText(item.copyright);
  const common = {
    date: item.date,
    title: toText(item.title),
    explanation: toText(item.explanation).replace(/^Explanation:\s*/, ''),
    ...(copyright ? { copyright } : {}),     // no author → no field at all
  };
  if (item.media_type === 'video') {
    return { ...common, media_type: 'video', url: videoAddress(item) };
  }
  return { ...common, media_type: 'image', url: smallCopy(item.hdurl), hdurl: item.hdurl };
}

function smallCopy(address: string): string {
  return address.replace('/content/dam/science/', '/dynamicimage/assets/science/') + '?w=600';
}

function videoAddress(item: NasaItem): string {
  const page = new DOMParser().parseFromString(item.basic_html, 'text/html');
  const address = page.querySelector('iframe[src], source[src]')?.getAttribute('src');
  return address ? new URL(address, API_URL).href : item.url;
}

export async function fetchPictures(days: number): Promise<Apod[]> {
  const data = await request(`${API_URL}?per_page=${days}`);
  if (!Array.isArray(data)) throw new ApiError(500);
  return data.filter(isNasaItem).map(toPicture);   // drop anything malformed, don't crash the gallery
}

export async function fetchPicture(date: string): Promise<Apod> {
  const data = await request(`${API_URL}/${date.slice(2).replaceAll('-', '')}`);
  if (!isNasaItem(data)) throw new ApiError(500);
  return toPicture(data);
}
