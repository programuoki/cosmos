// The gallery grid.

import { getState, getVisiblePictures } from '../state.js';
import { createCard } from '../components/card.js';
import { showStatus } from '../utils.js';
import { revealOnScroll } from '../observers.js';

const gallery = document.getElementById('gallery');

export function renderGallery() {
  const { isLoading, error, searchQuery } = getState();

  if (isLoading) {
    showStatus(gallery, 'Loading space pictures…');
    return;
  }

  if (error) {
    showStatus(gallery, `Could not load pictures: ${error}`);
    return;
  }

  const visible = getVisiblePictures();
  gallery.innerHTML = '';

  if (visible.length === 0) {
    showStatus(gallery, searchQuery
      ? `No pictures match "${searchQuery}".`
      : 'No pictures found.');
    return;
  }

  // A DocumentFragment batches DOM insertions into one reflow
  const frag = document.createDocumentFragment();
  visible.forEach(pic => frag.appendChild(createCard(pic)));
  gallery.appendChild(frag);

  // Fade the cards in as they scroll into view (IntersectionObserver,
  // not scroll events — see observers.js for why that matters).
  revealOnScroll([...gallery.querySelectorAll('.picture-card')]);
}
