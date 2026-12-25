// The gallery now renders every STATE, not just the happy path.
// It receives the current status and decides what to show.

import { createCard } from '../components/card.js';
import { toMessage } from '../errors.js';
import { showStatus } from '../utils.js';
import { revealOnScroll } from '../observers.js';

const gallery = document.getElementById('gallery');   // <div id="gallery" class="grid">

const alreadyShown = new Set();   // dates of the cards that have faded in once

export function renderGallery({
  isLoading, error, pictures, onRetry, isFavorite, onToggleFavorite, onOpen,
}) {
  // 1) Loading — before the data arrives
  if (isLoading) {
    showStatus(gallery, 'Loading space pictures…');
    return;
  }

  // 2) Error — the network or the API failed
  if (error) {
    showStatus(gallery, `Could not load pictures: ${toMessage(error)}`);
    if (error.retryable) addRetryButton(onRetry);
    return;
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
  const newCards = [];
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
function addRetryButton(onRetry) {
  const btn = document.createElement('button');
  btn.className = 'btn btn-primary';
  btn.textContent = 'Retry';
  btn.addEventListener('click', onRetry);
  gallery.querySelector('.status').append(document.createElement('br'), btn);
}
