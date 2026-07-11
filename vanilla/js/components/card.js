// The picture card used in the gallery.

import { isFavorite, toggleFavorite } from '../state.js';
import { navigate } from '../router.js';
import { showToast } from '../toast.js';
import { formatDateHuman, truncate } from '../utils.js';

export function createCard(pic) {
  const card = document.createElement('article');
  card.className = 'picture-card';

  const header = document.createElement('div');
  header.className = 'card-header';

  // APOD returns EITHER an image OR a video
  if (pic.media_type === 'image') {
    const img = document.createElement('img');
    img.src = pic.url;
    img.alt = pic.title;
    img.loading = 'lazy';
    header.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'video-placeholder';
    ph.textContent = '📹 Video';
    header.appendChild(ph);
  }

  header.appendChild(createFavButton(pic));
  card.appendChild(header);

  const body = document.createElement('div');
  body.className = 'card-body';

  const title = document.createElement('h2');
  title.textContent = pic.title;
  body.appendChild(title);

  const date = document.createElement('p');
  date.className = 'picture-date';
  date.textContent = formatDateHuman(pic.date);
  body.appendChild(date);

  card.appendChild(body);
  card.addEventListener('click', () => navigate(`/apod/${pic.date}`));

  return card;
}

function createFavButton(pic) {
  const fav = isFavorite(pic.date);

  const btn = document.createElement('button');
  btn.className = 'fav-btn' + (fav ? ' is-fav' : '');
  btn.textContent = fav ? '♥' : '♡';
  btn.title = fav ? 'Remove from collection' : 'Save to collection';
  btn.setAttribute('aria-label', btn.title);

  btn.addEventListener('click', (e) => {
    e.stopPropagation();          // don't also open the detail view!
    const wasFav = isFavorite(pic.date);
    toggleFavorite(pic);          // state notifies → views re-render themselves
    showToast(wasFav
      ? `Removed "${truncate(pic.title, 30)}"`
      : `Saved "${truncate(pic.title, 30)}"`);
  });

  return btn;
}
