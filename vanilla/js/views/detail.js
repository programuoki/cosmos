// A single picture — routed by date, so it's shareable and bookmarkable.

import { findPicture, isFavorite, toggleFavorite, addPicture } from '../state.js';
import { fetchPicture } from '../api.js';
import { showToast } from '../toast.js';
import { formatDateHuman, truncate, showStatus } from '../utils.js';

const detail = document.getElementById('detail');

export function renderDetail(route) {
  const pic = findPicture(route.date);

  if (!pic) {
    // Deep link: someone opened #/apod/2026-07-04 directly. Fetch just that one.
    showStatus(detail, 'Loading picture…');
    void loadSingle(route.date);
    return;
  }

  detail.innerHTML = '';

  if (pic.media_type === 'image') {
    const img = document.createElement('img');
    img.src = pic.hdurl || pic.url;      // hdurl is OPTIONAL — fall back
    img.alt = pic.title;
    img.className = 'detail-image';
    detail.appendChild(img);
  } else {
    const iframe = document.createElement('iframe');
    iframe.src = pic.url;
    iframe.width = '100%';
    iframe.height = '480';
    iframe.style.border = 'none';
    iframe.style.borderRadius = '12px';
    iframe.allowFullscreen = true;
    detail.appendChild(iframe);
  }

  const title = document.createElement('h2');
  title.className = 'detail-title';
  title.textContent = pic.title;
  detail.appendChild(title);

  const date = document.createElement('p');
  date.className = 'detail-date';
  date.textContent = formatDateHuman(pic.date, true);
  detail.appendChild(date);

  detail.appendChild(createFavAction(pic));

  const explanation = document.createElement('p');
  explanation.className = 'detail-explanation';
  explanation.textContent = pic.explanation;
  detail.appendChild(explanation);

  if (pic.copyright) {                   // copyright is OPTIONAL
    const c = document.createElement('p');
    c.className = 'detail-copyright';
    c.textContent = `© ${pic.copyright.trim()}`;
    detail.appendChild(c);
  }
}

function createFavAction(pic) {
  const wrap = document.createElement('p');
  wrap.style.marginBottom = '1.25rem';

  const fav = isFavorite(pic.date);
  const btn = document.createElement('button');
  btn.className = 'btn ' + (fav ? 'btn-danger' : 'btn-primary');
  btn.textContent = fav ? '♥ Remove from collection' : '♡ Save to collection';

  btn.addEventListener('click', () => {
    const wasFav = isFavorite(pic.date);
    toggleFavorite(pic);
    showToast(wasFav
      ? `Removed "${truncate(pic.title, 30)}"`
      : `Saved "${truncate(pic.title, 30)}"`);
  });

  wrap.appendChild(btn);
  return wrap;
}

async function loadSingle(date) {
  try {
    const pic = await fetchPicture(date);
    addPicture(pic);            // notifies → renderDetail runs again with the data
  } catch (error) {
    showStatus(detail, `Could not load that picture: ${error.message}`);
  }
}
