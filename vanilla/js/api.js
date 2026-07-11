// Everything that talks to the NASA API. Nothing else calls fetch().
//
// Note the TYPED errors: the caller can tell a rate-limit from a network
// failure and respond differently (retry vs "get your own API key").

import { API_KEY, API_URL } from './config.js';
import { formatDateParam } from './utils.js';
import { NetworkError, RateLimitError, NotFoundError, ApiError } from './errors.js';

/** One place where every response is checked and turned into a typed error */
async function request(url) {
  let response;

  try {
    response = await fetch(url);
  } catch (cause) {
    // fetch() only rejects on network failure (offline, DNS, CORS)
    throw new NetworkError(cause);
  }

  if (response.ok) {
    return response.json();
  }

  if (response.status === 429) throw new RateLimitError();
  if (response.status === 404) throw new NotFoundError('That picture');

  // NASA sometimes 403s a rate-limited DEMO_KEY instead of 429
  if (response.status === 403) {
    const body = await response.text().catch(() => '');
    if (body.toLowerCase().includes('rate limit')) throw new RateLimitError();
  }

  const body = await response.text().catch(() => '');
  throw new ApiError(response.status, body);
}

/** Fetch the last N days of Astronomy Pictures of the Day */
export async function fetchPictures(days) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - (days - 1));

  const url = `${API_URL}?api_key=${API_KEY}` +
    `&start_date=${formatDateParam(startDate)}` +
    `&end_date=${formatDateParam(endDate)}`;

  const data = await request(url);
  return data.reverse();          // newest first
}

/** Fetch one picture by date — used for deep links (#/apod/2026-07-11) */
export function fetchPicture(date) {
  return request(`${API_URL}?api_key=${API_KEY}&date=${date}`);
}
