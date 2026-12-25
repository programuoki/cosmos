// The picture card — now INTERACTIVE. Two click targets, one nested in the other:
// the whole card opens the detail view, and the ♡ button inside it saves the
// picture. That nesting is the classic bubbling trap this lesson is about.
//
// The card does NOT know what "open" or "save" actually do — the caller passes
// handlers IN (onOpen, onToggleFavorite) and says whether the picture is saved
// (isFavorite). A real router arrives in lesson 21.

import type { Apod } from '../types.js';
import { formatDateHuman } from '../lib/utils.js';

interface CardOptions {
  onOpen?: (pic: Apod) => void;
  onToggleFavorite?: (pic: Apod) => void;
  isFavorite?: boolean;
}

export function createCard(
  pic: Apod, { onOpen, onToggleFavorite, isFavorite = false }: CardOptions = {},
): HTMLElement {
  const card = document.createElement('article');
  card.className = 'picture-card';

  const header = document.createElement('div');
  header.className = 'card-header';

  if (pic.media_type === 'image') {
    const img = document.createElement('img');
    img.src = pic.url;
    img.alt = pic.title;          // a real alt — screen readers read it, not decoration
    img.loading = 'lazy';         // native lazy-loading (more in lesson 12)
    header.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'video-placeholder';
    ph.textContent = '📹 Video';  // a video address in an <img> would be a broken picture
    header.appendChild(ph);
  }

  header.appendChild(createFavButton(pic, isFavorite, onToggleFavorite));   // the ♡, nested inside the card
  card.appendChild(header);

  const body = document.createElement('div');
  body.className = 'card-body';

  const title = document.createElement('h2');
  title.textContent = pic.title;     // textContent — NEVER innerHTML for API data
  body.appendChild(title);

  const date = document.createElement('p');
  date.className = 'picture-date';
  date.textContent = formatDateHuman(pic.date);
  body.appendChild(date);

  card.appendChild(body);

  // Clicking anywhere on the card opens the detail view...
  card.addEventListener('click', () => {
    if (onOpen) onOpen(pic);    // handlers are optional — the gallery may not wire them yet
  });

  return card;                   // caller decides where to put it
}

function createFavButton(
  pic: Apod, isFavorite: boolean, onToggleFavorite?: (pic: Apod) => void,
): HTMLElement {
  const btn = document.createElement('button');
  btn.className = 'fav-btn' + (isFavorite ? ' is-fav' : '');
  btn.textContent = isFavorite ? '♥' : '♡';
  btn.title = isFavorite ? 'Remove from collection' : 'Save to collection';
  btn.setAttribute('aria-label', btn.title);

  btn.addEventListener('click', (e) => {
    e.stopPropagation();          // ...but NOT when you click the ♡ inside it!

    // The button no longer flips itself: the gallery is drawn again, and the ♡
    // shows what the DATA says.
    if (onToggleFavorite) onToggleFavorite(pic);
  });

  return btn;
}
