// The gallery now renders every STATE, not just the happy path.
// It receives the current status and decides what to show.

import { createCard } from '../components/card.js';
import type { Apod, LoadStatus } from '../types.js';
import { byId, showStatus, assertNever } from '../lib/utils.js';
import { revealOnScroll } from '../observers.js';

const gallery = byId('gallery');   // <div id="gallery" class="grid">

const alreadyShown = new Set<string>();   // dates of the cards that have faded in once

interface GalleryProps {
  status: LoadStatus;
  pictures: Apod[];
  onRetry: () => void;
  isFavorite: (date: string) => boolean;
  onToggleFavorite: (pic: Apod) => void;
  onOpen: (pic: Apod) => void;
}

export function renderGallery({
  status, pictures, onRetry, isFavorite, onToggleFavorite, onOpen,
}: GalleryProps): void {
  switch (status.state) {
    case 'idle':
    case 'loading':
      showStatus(gallery, 'Loading space pictures…');
      return;
    case 'error':
      showStatus(gallery, `Could not load pictures: ${status.message}`);
      if (status.retryable) addRetryButton(onRetry);
      return;
    case 'loaded':
      break;
    default:
      assertNever(status);
  }

  // 3) Empty — loaded fine, but nothing to show
  if (pictures.length === 0) {
    showStatus(gallery, 'No pictures found.');
    return;
  }

  // 4) Loaded — the happy path
  gallery.innerHTML = '';                              // clear the old render

  // A DocumentFragment is an off-screen container. We build the whole list of
  // cards inside it, then append ONCE — so the browser reflows the page a single
  // time, not once per card.
  const frag = document.createDocumentFragment();
  const newCards: HTMLElement[] = [];
  pictures.forEach(pic => {
    const card = createCard(pic, {
      isFavorite: isFavorite(pic.date), onToggleFavorite, onOpen,
    });
    frag.appendChild(card);
    if (!alreadyShown.has(pic.date)) newCards.push(card);
    alreadyShown.add(pic.date);
  });
  gallery.appendChild(frag);

  // Fade the cards in as they scroll into view — via IntersectionObserver, not
  // scroll events (see observers.js for why that matters).
  // Only the new ones: a click on ♡ redraws the grid, and it must not blink.
  revealOnScroll(newCards);
}

/** Some errors pass by themselves (no network, 429, 5xx): offer another try. */
function addRetryButton(onRetry: () => void): void {
  const btn = document.createElement('button');
  btn.className = 'btn btn-primary';
  btn.textContent = 'Retry';
  btn.addEventListener('click', onRetry);
  gallery.querySelector('.status')?.append(document.createElement('br'), btn);
}
