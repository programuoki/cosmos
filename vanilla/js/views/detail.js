// A single picture — routed by date, so it's shareable and bookmarkable.

import { findPicture, isFavorite, toggleFavorite, addPicture } from '../state.js';
import { fetchPicture } from '../api.js';
import { toMessage } from '../errors.js';
import { formatDateHuman, showStatus } from '../utils.js';

const detail = document.getElementById('detail');
let requestedDate = null;        // every state change draws again: ask NASA only once

export function renderDetail(route) {
  const pic = findPicture(route.date);

  if (!pic) {
    // Deep link: someone opened #/apod/2026-07-04 directly. Fetch just that one.
    if (requestedDate !== route.date) loadSingle(route.date);
    return;
  }

  detail.innerHTML = '';
  detail.appendChild(pic.media_type === 'image' ? createImage(pic) : createVideo(pic));

  const title = document.createElement('h2');
  title.className = 'detail-title';
  title.textContent = pic.title;

  const date = document.createElement('p');
  date.className = 'detail-date';
  date.textContent = formatDateHuman(pic.date, true);

  const saved = isFavorite(pic.date);
  const favBtn = document.createElement('button');
  favBtn.className = 'btn ' + (saved ? 'btn-danger' : 'btn-primary');
  favBtn.textContent = saved ? '♥ Remove from collection' : '♡ Save to collection';
  favBtn.addEventListener('click', () => toggleFavorite(pic));

  const explanation = document.createElement('p');
  explanation.className = 'detail-explanation';
  explanation.textContent = pic.explanation;

  // The biggest version there is. A video has no hdurl, so link to the video itself.
  const original = document.createElement('a');
  original.className = 'text-link';
  original.href = pic.hdurl || pic.url;
  original.textContent = 'Open the original';

  detail.append(title, date, favBtn, explanation, original);

  if (pic.copyright) {                                    // NASA's own pictures have none
    const copyright = document.createElement('p');
    copyright.className = 'detail-copyright';
    copyright.textContent = `© ${pic.copyright}`;
    detail.appendChild(copyright);
  }
}

function createImage(pic) {
  const img = document.createElement('img');
  img.className = 'detail-image';
  img.src = pic.url.replace('?w=600', '?w=1600');        // a bigger copy for a big place
  img.alt = pic.title;
  return img;
}

/** NASA's videos are either files (.mp4) or a page with a player (YouTube). */
function createVideo(pic) {
  const isFile = pic.url.endsWith('.mp4');
  const player = document.createElement(isFile ? 'video' : 'iframe');
  player.className = 'detail-image';
  player.src = pic.url;
  player.title = pic.title;
  if (isFile) player.controls = true;
  else player.height = '480';
  return player;
}

async function loadSingle(date) {
  requestedDate = date;
  showStatus(detail, 'Loading picture…');
  try {
    addPicture(await fetchPicture(date));    // notifies → renderDetail runs again with the data
  } catch (error) {
    showStatus(detail, `Could not load that picture: ${toMessage(error)}`);
  }
}
