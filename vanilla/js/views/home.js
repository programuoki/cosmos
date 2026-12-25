// The landing page: today's picture and three numbers.

import { getState } from '../state.js';
import { formatDateHuman } from '../utils.js';

const heroFeature = document.getElementById('hero-feature');
const statPictures = document.getElementById('stat-pictures');
const statSaved = document.getElementById('stat-saved');
const statRated = document.getElementById('stat-rated');

export function renderHome() {
  const { pictures, favorites } = getState();

  if (pictures.length > 0) renderFeatured(pictures[0]);     // newest first

  statPictures.textContent = pictures.length > 0 ? String(pictures.length) : '—';
  statSaved.textContent = String(favorites.length);
  statRated.textContent = String(favorites.filter(f => f.rating > 0).length);
}

function renderFeatured(pic) {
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
