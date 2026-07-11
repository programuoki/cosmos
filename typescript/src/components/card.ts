import type { Apod } from '../types.js';
import { isSaved, toggleSaved } from '../state.js';
import { navigate } from '../lib/router.js';
import { showToast } from './toast.js';
import { el } from '../lib/dom.js';
import { formatDate, truncate } from '../lib/utils.js';

export function createCard(pic: Apod): HTMLElement {
  const header = el('div', { class: 'card-header' }, [
    // NARROWING. Inside this branch the compiler knows pic is an ApodImage,
    // so `pic.url` is safe. In the else branch it knows it's a video.
    // You cannot forget the check — the code will not compile without it.
    pic.media_type === 'image'
      ? el('img', { src: pic.url, alt: pic.title, loading: 'lazy' })
      : el('div', { class: 'video-placeholder', textContent: '📹 Video' }),
    createSaveButton(pic),
  ]);

  const body = el('div', { class: 'card-body' }, [
    el('h2', { textContent: pic.title }),
    el('p', { class: 'picture-date', textContent: formatDate(pic.date) }),
  ]);

  const card = el('article', { class: 'picture-card' }, [header, body]);
  card.addEventListener('click', () => navigate(`/apod/${pic.date}`));

  return card;
}

function createSaveButton(pic: Apod): HTMLButtonElement {
  const saved = isSaved(pic.date);

  const button = el('button', {
    class: `fav-btn${saved ? ' is-fav' : ''}`,
    textContent: saved ? '♥' : '♡',
    title: saved ? 'Remove from collection' : 'Save to collection',
  });
  button.setAttribute('aria-label', button.title);

  button.addEventListener('click', (event) => {
    event.stopPropagation(); // don't also open the detail view
    const wasSaved = isSaved(pic.date);
    toggleSaved(pic);
    showToast(
      wasSaved
        ? `Removed "${truncate(pic.title, 30)}"`
        : `Saved "${truncate(pic.title, 30)}"`,
    );
  });

  return button;
}
