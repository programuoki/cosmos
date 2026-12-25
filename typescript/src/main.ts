// The entry point. Every module owns one thing; main.js only connects them:
// routes → views, the state → the view on the screen, the search box → the URL.

import {
  getState, subscribe, isSaved, toggleSaved, getVisiblePictures,
  setPictures, setStatus, setSearchQuery, setDaysToShow, setCollectionQuery,
} from './state.js';
import { fetchPictures } from './lib/api.js';
import { AppError, toMessage } from './lib/errors.js';
import { onRoute, onNotFound, initRouter, getCurrentRoute, navigate } from './router.js';
import { getParams, setParams } from './url-state.js';
import { renderHome } from './views/home.js';
import { renderGallery } from './views/gallery.js';
import { renderCollection, initCollection } from './views/collection.js';
import { renderDetail } from './views/detail.js';
import { initSettings } from './views/settings.js';
import { initContact } from './views/contact.js';
import { initRegister } from './views/register.js';
import { initModal } from './components/modal.js';
import { initConfirm } from './components/confirm.js';
import { announce } from './a11y.js';
import { getSettings } from './settings-store.js';
import { register, initShortcuts } from './shortcuts.js';
import { initTheme, toggleTheme } from './theme.js';
import { byId, debounce } from './lib/utils.js';

const searchInput = byId('search') as HTMLInputElement;   // <input type="search" id="search">
const rangeSelect = byId('range') as HTMLSelectElement;
const collectionSearch = byId('collection-search') as HTMLInputElement;
const favCount = byId('fav-count');              // in the menu

// ---------- One view on the screen at a time ----------
function showView(name: string): void {
  document.querySelectorAll('main > section').forEach(section => {
    section.classList.toggle('hidden', section.id !== `${name}-view`);
  });
  document.querySelectorAll<HTMLElement>('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.route === name);
  });
}

function renderGalleryView() {
  renderGallery({
    status: getState().status, pictures: getVisiblePictures(), onRetry: load,
    isFavorite: isSaved, onToggleFavorite: toggleSaved,
    onOpen: pic => navigate(`/apod/${pic.date}`),
  });
}

// The views that show data from the state. The forms draw themselves.
const renderers: Record<string, () => void> = {
  home: renderHome,
  gallery: renderGalleryView,
  collection: renderCollection,
  detail: () => renderDetail(getCurrentRoute().date ?? ''),
};

function renderCurrentView() {
  const route = getCurrentRoute();
  renderers[route.name]?.();
  favCount.textContent = String(getState().saved.length);
}

// The state changed → draw the view that is on the screen. The others are drawn
// when their route opens.
subscribe(renderCurrentView);

// ---------- Routes ----------
for (const name of ['home', 'gallery', 'collection', 'detail', 'settings', 'contact', 'register']) {
  onRoute(name, () => {
    showView(name);
    renderCurrentView();
  });
}
onNotFound(() => showView('notfound'));

// ---------- The gallery's controls ↔ the URL ----------
function restoreFromURL() {
  const { q = '', days = getSettings().defaultDays } = getParams();
  searchInput.value = q;
  rangeSelect.value = String(days);
  setSearchQuery(q);
  setDaysToShow(Number(days));
}

// debounce: only filter once the user STOPS typing for 250ms — not on every key
searchInput.addEventListener('input', debounce(() => {
  const query = searchInput.value.trim();
  setSearchQuery(query);
  setParams({ q: query });
}, 250));

rangeSelect.addEventListener('change', () => {
  setDaysToShow(Number(rangeSelect.value));
  setParams({ days: rangeSelect.value });
  load();
});

collectionSearch.addEventListener('input', debounce(() => {
  setCollectionQuery(collectionSearch.value.trim());
}, 250));

byId('back-button').addEventListener('click', () => history.back());

// ---------- Keyboard shortcuts (lesson 10) ----------
register('h', () => navigate('/'));
register('g', () => navigate('/gallery'));
register('c', () => navigate('/collection'));
register('t', toggleTheme);
register('/', () => {
  navigate('/gallery');
  setTimeout(() => searchInput.focus(), 50);     // after the gallery is on the screen
});

// ---------- Data ----------
async function load(): Promise<void> {
  setStatus({ state: 'loading' });
  try {
    const pictures = await fetchPictures(getState().daysToShow);
    setPictures(pictures);
    announce(`${pictures.length} pictures loaded.`);     // for screen readers
  } catch (e) {
    setStatus({
      state: 'error',
      message: toMessage(e),
      retryable: e instanceof AppError && e.retryable,
    });
  }
}

// ---------- Start ----------
initCollection();          // the sort buttons
initTheme();
initSettings();
initContact();
initRegister();
initModal();
initConfirm();
initShortcuts();

restoreFromURL();
initRouter();              // opens the view the address asks for
load();
