// The landing page: today's picture and three numbers.

import type { Apod } from '../types.js';
import { getState } from '../state.js';
import { byId, formatDateHuman } from '../lib/utils.js';

const heroFeature = byId('hero-feature');
const statPictures = byId('stat-pictures');
const statSaved = byId('stat-saved');
const statRated = byId('stat-rated');

export function renderHome(): void {
  const { pictures, saved } = getState();

  const newest = pictures[0];
  if (newest) renderFeatured(newest);

  statPictures.textContent = pictures.length > 0 ? String(pictures.length) : '—';
  statSaved.textContent = String(saved.length);
  statRated.textContent = String(saved.filter(s => s.rating > 0).length);
}

function renderFeatured(pic: Apod): void {
  heroFeature.innerHTML = '';

  if (pic.media_type === 'image') {
    const img = document.createElement('img');
    img.src = pic.url;
    img.alt = pic.title;
    heroFeature.appendChild(img);
  }

  const body = document.createElement('div');
  body.className = 'hero-feature-body';

  const label = document.createElement('p');
  label.className = 'hero-feature-label';
  label.textContent = "Today's picture";

  const title = document.createElement('h3');
  const link = document.createElement('a');
  link.className = 'text-link';
  link.href = `#/apod/${pic.date}`;                        // a route, so a plain link is enough
  link.textContent = pic.title;
  title.appendChild(link);

  const date = document.createElement('p');
  date.className = 'hero-feature-date';
  date.textContent = formatDateHuman(pic.date, true);

  body.append(label, title, date);
  heroFeature.appendChild(body);
}
