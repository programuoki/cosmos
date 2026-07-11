// The landing page: hero + today's picture + stats.

import { getState } from '../state.js';
import { navigate } from '../router.js';
import { formatDateHuman } from '../utils.js';

const heroFeature = document.getElementById('hero-feature');
const statPictures = document.getElementById('stat-pictures');
const statSaved = document.getElementById('stat-saved');
const statRated = document.getElementById('stat-rated');

export function renderHome() {
  const { pictures, favorites, error } = getState();

  if (error) {
    heroFeature.innerHTML =
      '<div class="hero-feature-body"><p class="muted">Could not load today\'s picture.</p></div>';
  } else {
    const featured = pictures[0];       // most recent
    if (featured) renderFeatured(featured);
  }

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
  } else {
    const ph = document.createElement('div');
    ph.className = 'video-placeholder';
    ph.style.height = '320px';
    ph.textContent = '📹 Video';
    heroFeature.appendChild(ph);
  }

  const body = document.createElement('div');
  body.className = 'hero-feature-body';

  const label = document.createElement('p');
  label.className = 'hero-feature-label';
  label.textContent = "Today's picture";
  body.appendChild(label);

  const title = document.createElement('h3');
  title.textContent = pic.title;
  body.appendChild(title);

  const date = document.createElement('p');
  date.className = 'hero-feature-date';
  date.textContent = formatDateHuman(pic.date, true);
  body.appendChild(date);

  heroFeature.appendChild(body);

  heroFeature.style.cursor = 'pointer';
  heroFeature.onclick = () => navigate(`/apod/${pic.date}`);
}
