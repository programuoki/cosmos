// The entry point. Wires the modules together and starts the app.
//
// Notice how small this is: each module owns its own concern, and
// main.js just connects them.

import { fetchPictures } from './api.js';
import {
  getState, subscribe,
  setPictures, setLoading, setError,
  setSearchQuery, setDaysToShow, setCollectionQuery, setPageSize,
} from './state.js';
import { initRouter, onRoute, onNotFound, getCurrentRoute, navigate } from './router.js';
import { initTheme, applyTheme } from './theme.js';
import { initModal } from './components/modal.js';
import { initConfirm } from './components/confirm.js';
import { renderHome } from './views/home.js';
import { renderGallery } from './views/gallery.js';
import { renderCollection, initCollection } from './views/collection.js';
import { renderDetail } from './views/detail.js';
import { renderSettings, initSettings } from './views/settings.js';
import { renderContact, initContact } from './views/contact.js';
import { renderRegister, initRegister } from './views/register.js';
import { getSettings } from './settings-store.js';
import { debounce } from './utils.js';
import { showToast } from './toast.js';
import { toMessage, reportError, installGlobalHandlers } from './errors.js';
import { announce } from './a11y.js';
import { getParams, setParams } from './url-state.js';
import { register as registerShortcut, initShortcuts } from './shortcuts.js';

// ---------- Views ----------
const views = {
  home: document.getElementById('home-view'),
  gallery: document.getElementById('gallery-view'),
  collection: document.getElementById('collection-view'),
  detail: document.getElementById('detail-view'),
  settings: document.getElementById('settings-view'),
  contact: document.getElementById('contact-view'),
  register: document.getElementById('register-view'),
  notfound: document.getElementById('notfound-view'),
};

const navLinks = document.querySelectorAll('.nav-link');
const favCount = document.getElementById('fav-count');

function showView(name) {
  Object.values(views).forEach(v => v.classList.add('hidden'));
  views[name]?.classList.remove('hidden');
  navLinks.forEach(link => {
    link.classList.toggle('active', link.dataset.route === name);
  });
}

// ---------- Routes ----------
onRoute('home', () => { showView('home'); renderHome(); });
onRoute('gallery', () => {
  showView('gallery');

  // Restore the search/filter from the URL, so a shared link shows the
  // same thing the sender was looking at.
  const params = getParams();
  if (params.q) {
    setSearchQuery(params.q);
    searchInput.value = params.q;
  }
  if (params.days) {
    setDaysToShow(Number(params.days));
    rangeSelect.value = params.days;
  }

  renderGallery();
});
onRoute('collection', () => { showView('collection'); renderCollection(); });
onRoute('detail', (route) => { showView('detail'); renderDetail(route); });
onRoute('settings', () => { showView('settings'); renderSettings(); });
onRoute('contact', () => { showView('contact'); renderContact(); });
onRoute('register', () => { showView('register'); renderRegister(); });
onNotFound(() => showView('notfound'));

// ---------- Re-render on state change ----------
// This is the big win of centralising state: ONE subscription re-renders
// whatever view is currently on screen. No more "did I remember to call
// renderGallery AND renderCollection AND renderHome?"
subscribe(() => {
  favCount.textContent = String(getState().favorites.length);

  const route = getCurrentRoute();
  if (route.name === 'home') renderHome();
  else if (route.name === 'gallery') renderGallery();
  else if (route.name === 'collection') renderCollection();
  else if (route.name === 'detail') renderDetail(route);
});

// ---------- Controls ----------
const searchInput = document.getElementById('search');
const rangeSelect = document.getElementById('range');
const collectionSearch = document.getElementById('collection-search');
const pageSizeSelect = document.getElementById('page-size');
const backButton = document.getElementById('back-button');

// Search is synced to the URL: #/gallery?q=moon
// So a search is shareable, survives a refresh, and the back button works.
searchInput.addEventListener('input', debounce((e) => {
  const query = e.target.value.trim();
  setSearchQuery(query);
  setParams({ q: query });
}));

rangeSelect.addEventListener('change', (e) => {
  const days = Number(e.target.value);
  setDaysToShow(days);
  setParams({ days });
  void loadPictures();
});

collectionSearch.addEventListener('input', debounce((e) => {
  setCollectionQuery(e.target.value.trim());
}));

pageSizeSelect.addEventListener('change', (e) => {
  setPageSize(Number(e.target.value));
});

backButton.addEventListener('click', () => history.back());

// ---------- Data loading ----------
async function loadPictures() {
  setLoading(true);

  try {
    const pictures = await fetchPictures(getState().daysToShow);
    setPictures(pictures);

    // Tell screen-reader users what a sighted user can just see
    announce(`${pictures.length} pictures loaded.`);
  } catch (error) {
    reportError(error, { days: getState().daysToShow });

    const message = toMessage(error);
    setError(message);
    showToast(message, 'error');

    // Retryable errors (network, rate limit, 5xx) get a retry button
    if (error.retryable) {
      offerRetry();
    }
  }
}

/** Show a retry button in the gallery for retryable failures */
function offerRetry() {
  const gallery = document.getElementById('gallery');
  const btn = document.createElement('button');
  btn.className = 'btn btn-primary';
  btn.textContent = 'Try again';
  btn.style.marginTop = '1rem';
  btn.addEventListener('click', () => void loadPictures());

  const status = gallery.querySelector('.status');
  status?.appendChild(document.createElement('br'));
  status?.appendChild(btn);
}

// ---------- Start ----------
// Catch anything nothing else caught — the app should never die silently
installGlobalHandlers((_error) => {
  showToast('Something went wrong. Please reload.', 'error');
});

// Warn if the user is offline
window.addEventListener('offline', () => showToast('You are offline', 'error'));
window.addEventListener('online', () => {
  showToast('Back online');
  void loadPictures();
});

// Apply saved settings before anything renders
const settings = getSettings();
setDaysToShow(settings.defaultDays);
setPageSize(settings.defaultPageSize);
rangeSelect.value = String(settings.defaultDays);
pageSizeSelect.value = String(settings.defaultPageSize);

initTheme();
initModal();
initConfirm();
initCollection();
initSettings();
initContact();
initRegister();
// ---------- Keyboard shortcuts ----------
registerShortcut('/', () => {
  navigate('/gallery');
  setTimeout(() => searchInput.focus(), 50);
}, 'Focus search');

registerShortcut('g', () => navigate('/gallery'), 'Go to gallery');
registerShortcut('c', () => navigate('/collection'), 'Go to collection');
registerShortcut('h', () => navigate('/'), 'Go home');
registerShortcut('t', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
}, 'Toggle theme');
registerShortcut('?', () => toggleShortcutHelp(), 'Show shortcuts');

initShortcuts();

function toggleShortcutHelp() {
  const panel = document.getElementById('shortcut-help');
  panel.classList.toggle('hidden');
}
document.getElementById('shortcut-close')
  .addEventListener('click', () => toggleShortcutHelp());

initRouter();          // renders the current route
void loadPictures();   // then fetches the data (state change → re-render)
