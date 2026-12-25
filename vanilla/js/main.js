// The entry point. Every module owns one thing; main.js only connects them:
// routes → views, the state → the view on the screen, the search box → the URL.

import {
  getState, subscribe, isFavorite, toggleFavorite, getVisiblePictures,
  setLoading, setPictures, setError, setSearchQuery, setDaysToShow, setCollectionQuery,
} from './state.js';
import { fetchPictures } from './api.js';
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
import { debounce } from './utils.js';

const searchInput = document.getElementById('search');   // <input type="search" id="search">
const rangeSelect = document.getElementById('range');
const collectionSearch = document.getElementById('collection-search');
const favCount = document.getElementById('fav-count');              // in the menu

// ---------- One view on the screen at a time ----------
function showView(name) {
  document.querySelectorAll('main > section').forEach(section => {
    section.classList.toggle('hidden', section.id !== `${name}-view`);
  });
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.route === name);
  });
}

function renderGalleryView() {
  const { isLoading, error } = getState();
  renderGallery({
    isLoading, error, pictures: getVisiblePictures(), onRetry: load,
    isFavorite, onToggleFavorite: toggleFavorite,
    onOpen: pic => navigate(`/apod/${pic.date}`),
  });
}

// The views that show data from the state. The forms draw themselves.
const renderers = {
  home: renderHome,
  gallery: renderGalleryView,
  collection: renderCollection,
  detail: renderDetail,
};

function renderCurrentView() {
  const route = getCurrentRoute();
  renderers[route.name]?.(route);
  favCount.textContent = String(getState().favorites.length);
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
searchInput.addEventListener('input', debounce((e) => {
  const query = e.target.value.trim();
  setSearchQuery(query);
  setParams({ q: query });
}, 250));

rangeSelect.addEventListener('change', () => {
  setDaysToShow(Number(rangeSelect.value));
  setParams({ days: rangeSelect.value });
  load();
});

collectionSearch.addEventListener('input', debounce((e) => {
  setCollectionQuery(e.target.value.trim());
}, 250));

document.getElementById('back-button').addEventListener('click', () => history.back());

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
async function load() {
  setLoading();
  try {
    const pictures = await fetchPictures(getState().daysToShow);
    setPictures(pictures);
    announce(`${pictures.length} pictures loaded.`);     // for screen readers
  } catch (e) {
    setError(e);                          // the whole error: the gallery needs its type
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
