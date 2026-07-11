import type { Apod } from '../types.js';
import { findPicture, isSaved, toggleSaved, addPicture } from '../state.js';
import { fetchPicture } from '../lib/api.js';
import { showToast } from '../components/toast.js';
import { byId, clear, el } from '../lib/dom.js';
import { formatDate, truncate } from '../lib/utils.js';
import { toMessage, reportError } from '../lib/errors.js';

export function renderDetail(date: string): void {
  const detail = byId('detail');
  const pic = findPicture(date);

  if (!pic) {
    // Deep link: someone opened #/apod/2026-07-04 on a fresh page load.
    clear(detail);
    detail.append(el('p', { class: 'status', textContent: 'Loading picture…' }));
    void loadSingle(date);
    return;
  }

  clear(detail);
  detail.append(
    createMedia(pic),
    el('h2', { class: 'detail-title', textContent: pic.title }),
    el('p', { class: 'detail-date', textContent: formatDate(pic.date, true) }),
    createSaveAction(pic),
    el('p', { class: 'detail-explanation', textContent: pic.explanation }),
  );

  // `copyright` is optional in the type, so the compiler REQUIRES this check.
  // The vanilla version had the same `if` — but only because the author
  // remembered. Here it is enforced.
  if (pic.copyright !== undefined) {
    detail.append(
      el('p', {
        class: 'detail-copyright',
        textContent: `© ${pic.copyright.trim()}`,
      }),
    );
  }
}

function createMedia(pic: Apod): HTMLElement {
  if (pic.media_type === 'image') {
    // Narrowed to ApodImage — `hdurl` is now legal to read.
    // `?? pic.url` is required: hdurl is optional even on images.
    return el('img', {
      src: pic.hdurl ?? pic.url,
      alt: pic.title,
      class: 'detail-image',
    });
  }

  // Narrowed to ApodVideo. Reaching for `pic.hdurl` here is a compile error.
  const iframe = el('iframe', { src: pic.url, width: '100%', height: '480' });
  iframe.style.border = 'none';
  iframe.style.borderRadius = '12px';
  iframe.allowFullscreen = true;
  return iframe;
}

function createSaveAction(pic: Apod): HTMLElement {
  const saved = isSaved(pic.date);

  const button = el('button', {
    class: `btn ${saved ? 'btn-danger' : 'btn-primary'}`,
    textContent: saved ? '♥ Remove from collection' : '♡ Save to collection',
  });

  button.addEventListener('click', () => {
    const wasSaved = isSaved(pic.date);
    toggleSaved(pic);
    showToast(
      wasSaved
        ? `Removed "${truncate(pic.title, 30)}"`
        : `Saved "${truncate(pic.title, 30)}"`,
    );
  });

  const wrapper = el('p', {}, [button]);
  wrapper.style.marginBottom = '1.25rem';
  return wrapper;
}

async function loadSingle(date: string): Promise<void> {
  try {
    const pic = await fetchPicture(date);
    addPicture(pic);
  } catch (error) {
    reportError(error, { date });
    const detail = byId('detail');
    clear(detail);
    detail.append(el('p', { class: 'status', textContent: toMessage(error) }));
  }
}
