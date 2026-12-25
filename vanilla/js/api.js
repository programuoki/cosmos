// Everything that talks to the NASA API lives here. Nothing else calls fetch().
// Its errors are TYPED, so callers can tell a rate-limit from a network failure.

import { API_URL } from './config.js';
import { NetworkError, RateLimitError, NotFoundError, ApiError } from './errors.js';
import { toText } from './utils.js';   // add this helper to utils.js (see prose)

async function request(url) {
  let response;
  try {
    response = await fetch(url);
  } catch (cause) {
    throw new NetworkError(cause);         // only a network failure lands here
  }

  // fetch() only REJECTS on a network failure (offline, DNS, CORS). A 404 or
  // 500 is a "successful" fetch with an error status — so you MUST check
  // response.ok yourself, or you'll treat the error answer as pictures.
  if (response.ok) return response.json();

  if (response.status === 429) throw new RateLimitError();
  if (response.status === 404) throw new NotFoundError('That picture');
  throw new ApiError(response.status, await response.text().catch(() => ''));
}

/**
 * NASA's answer → OUR picture. The only function that knows NASA's field names.
 * When NASA changes them, this is the only place we fix.
 */
function toPicture(item) {
  const isVideo = item.media_type === 'video';
  return {
    date: item.date,                                 // "YYYY-MM-DD", one per day: our id
    title: toText(item.title),
    explanation: toText(item.explanation).replace(/^Explanation:\s*/, ''),
    copyright: toText(item.copyright) || undefined,  // not every picture has an author
    media_type: isVideo ? 'video' : 'image',
    url: isVideo ? videoAddress(item) : smallCopy(item.hdurl),
    hdurl: isVideo ? undefined : item.hdurl,         // the original; videos have none
  };
}

/** The original can be 20 MB. NASA also makes a copy as wide as we ask for. */
function smallCopy(address) {
  return address.replace('/content/dam/science/', '/dynamicimage/assets/science/') + '?w=600';
}

/** NASA gives no video address, only a piece of HTML with the player inside. */
function videoAddress(item) {
  const page = new DOMParser().parseFromString(item.basic_html, 'text/html');
  const address = page.querySelector('iframe[src], source[src]')?.getAttribute('src');
  return address ? new URL(address, API_URL).href : item.url;   // no player → NASA's article
}

/** The newest pictures, one per day, newest first. NASA gives at most 25. */
export async function fetchPictures(days) {
  const data = await request(`${API_URL}?per_page=${days}`);
  return data.map(toPicture);
}

/** One day. NASA wants the date as YYMMDD: "2019-07-12" → "190712" */
export async function fetchPicture(date) {
  const day = date.slice(2).replaceAll('-', '');
  return toPicture(await request(`${API_URL}/${day}`));
}
