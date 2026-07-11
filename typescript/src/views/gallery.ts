import { getState, getVisiblePictures } from '../state.js';
import { createCard } from '../components/card.js';
import { byId, clear, el } from '../lib/dom.js';
import { assertNever } from '../lib/utils.js';
import { revealOnScroll } from '../lib/observers.js';

export function renderGallery(onRetry: () => void): void {
  const gallery = byId('gallery');
  const { status, searchQuery } = getState();

  clear(gallery);

  // Exhaustive switch over the status union.
  // Add a new status ('refreshing', say) and this becomes a compile error
  // until you handle it here. That is `assertNever` doing its job.
  switch (status.state) {
    case 'idle':
    case 'loading':
      gallery.append(el('p', { class: 'status', textContent: 'Loading space pictures…' }));
      return;

    case 'error': {
      const message = el('p', { class: 'status', textContent: status.message });
      gallery.append(message);

      if (status.retryable) {
        const retry = el('button', { class: 'btn btn-primary', textContent: 'Try again' });
        retry.style.marginTop = '1rem';
        retry.addEventListener('click', onRetry);
        message.append(el('br'), retry);
      }
      return;
    }

    case 'loaded':
      break;

    default:
      assertNever(status);
  }

  const visible = getVisiblePictures();

  if (visible.length === 0) {
    gallery.append(
        el('p', {
          class: 'status',
          textContent: searchQuery
              ? `No pictures match "${searchQuery}".`
              : 'No pictures found.',
        }),
    );
    return;
  }

  const fragment = document.createDocumentFragment();
  visible.forEach((pic) => fragment.append(createCard(pic)));
  gallery.append(fragment);

  // Observe the cards we just added, so they fade in as they scroll into view.
  // This MUST live here, next to the render that created them — the previous
  // version called it from one caller but not the other, so cards rendered
  // at opacity:0 and never revealed. Render and observe belong together.
  revealOnScroll([...gallery.querySelectorAll<HTMLElement>('.picture-card')]);
}