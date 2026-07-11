import type { Apod } from '../types.js';
import { getState } from '../state.js';
import { navigate } from '../lib/router.js';
import { byId, clear, el } from '../lib/dom.js';
import { formatDate } from '../lib/utils.js';

export function renderHome(): void {
  const { pictures, saved, status } = getState();
  const feature = byId('hero-feature');

  if (status.state === 'error') {
    clear(feature);
    feature.append(
      el('div', { class: 'hero-feature-body' }, [
        el('p', { class: 'muted', textContent: "Could not load today's picture." }),
      ]),
    );
  } else {
    const featured = pictures[0];
    if (featured) renderFeatured(feature, featured);
  }

  byId('stat-pictures').textContent = pictures.length > 0 ? String(pictures.length) : '—';
  byId('stat-saved').textContent = String(saved.length);
  byId('stat-rated').textContent = String(saved.filter((s) => s.rating > 0).length);
}

function renderFeatured(container: HTMLElement, pic: Apod): void {
  clear(container);

  container.append(
    pic.media_type === 'image'
      ? el('img', { src: pic.url, alt: pic.title })
      : el('div', { class: 'video-placeholder', textContent: '📹 Video' }),

    el('div', { class: 'hero-feature-body' }, [
      el('p', { class: 'hero-feature-label', textContent: "Today's picture" }),
      el('h3', { textContent: pic.title }),
      el('p', { class: 'hero-feature-date', textContent: formatDate(pic.date, true) }),
    ]),
  );

  container.style.cursor = 'pointer';
  container.onclick = () => navigate(`/apod/${pic.date}`);
}
