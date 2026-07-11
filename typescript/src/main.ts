/**
 * Entry point.
 *
 * Wires the modules together and starts the app. Notice how little logic
 * lives here — each module owns its own concern.
 */

import type { RouteName } from './types.js';
import { fetchPictures } from './lib/api.js';
import {
  getState, subscribe,
  setPictures, setStatus,
  setSearchQuery, setDaysToShow, setCollectionQuery, setPageSize,
} from './state.js';
import {
  initRouter, onRoute, navigate, getParams, setParams, parseRoute,
} from './lib/router.js';
import { initTheme, applyTheme, getTheme } from './lib/theme.js';
import { getSettings } from './lib/settings-store.js';
import { initModal } from './components/modal.js';
import { initConfirm } from './components/confirm.js';
import { showToast } from './components/toast.js';
import { renderHome } from './views/home.js';
import { renderGallery } from './views/gallery.js';
import { renderCollection, initCollection } from './views/collection.js';
import { renderDetail } from './views/detail.js';
import { renderSettings, initSettings } from './views/settings.js';
import { renderContact, initContact } from './views/contact.js';
import { renderRegister, initRegister } from './views/register.js';
import { byId, queryAll } from './lib/dom.js';
import { debounce } from './lib/utils.js';
import { toMessage, isRetryable, reportError } from './lib/errors.js';
import { announce } from './lib/a11y.js';
import { register as registerShortcut, initShortcuts } from './lib/shortcuts.js';

// ---------- Views ----------

// Record<RouteName, HTMLElement> means the compiler CHECKS that every route
// has a view. Add a route to the union and forget its view → compile error.
const views: Record<RouteName, HTMLElement> = {
  home: byId('home-view'),
  gallery: byId('gallery-view'),
  collection: byId('collection-view'),
  detail: byId('detail-view'),
  settings: byId('settings-view'),
  contact: byId('contact-view'),
  register: byId('register-view'),
  notfound: byId('notfound-view'),
};

function showView(name: RouteName): void {
  Object.values(views).forEach((view) => view.classList.add('hidden'));
  views[name].classList.remove('hidden');

  queryAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset['route'] === name);
  });
}

// ---------- Data ----------

async function loadPictures(): Promise<void> {
  setStatus({ state: 'loading' });

  try {
    const pictures = await fetchPictures(getState().daysToShow);
    setPictures(pictures);
    announce(`${pictures.length} pictures loaded.`);
  } catch (error) {
    reportError(error, { days: getState().daysToShow });

    setStatus({
      state: 'error',
      message: toMessage(error),
      retryable: isRetryable(error),
    });

    showToast(toMessage(error), 'error');
  }
}

// ---------- Routes ----------

onRoute('home', () => {
  showView('home');
  renderHome();
});

onRoute('gallery', () => {
  showView('gallery');

  // Restore filters from the URL, so a shared link shows what the sender saw.
  const params = getParams();
  const search = byId<HTMLInputElement>('search');
  const range = byId<HTMLSelectElement>('range');

  if (params['q'] !== undefined) {
    setSearchQuery(params['q']);
    search.value = params['q'];
  }
  if (params['days'] !== undefined) {
    setDaysToShow(Number(params['days']));
    range.value = params['days'];
  }

  renderGallery(() => void loadPictures());
});

onRoute('collection', () => {
  showView('collection');
  renderCollection();
});

onRoute('detail', (route) => {
  showView('detail');
  // The Route union guarantees a `date` on this branch — no optional check.
  if (route.name === 'detail') renderDetail(route.date);
});

onRoute('settings', () => {
  showView('settings');
  renderSettings();
});

onRoute('contact', () => {
  showView('contact');
  renderContact();
});

onRoute('register', () => {
  showView('register');
  renderRegister();
});

onRoute('notfound', () => showView('notfound'));

// ---------- Re-render on state change ----------

// ONE subscription keeps every view in sync. Compare the vanilla version,
// where each action had to remember to call renderGallery() AND
// renderCollection() AND renderHome().
subscribe((state) => {
  byId('fav-count').textContent = String(state.saved.length);

  const route = parseRoute();

  switch (route.name) {
    case 'home':
      renderHome();
      break;
    case 'gallery':
      renderGallery(() => void loadPictures());
      break;
    case 'collection':
      renderCollection();
      break;
    case 'detail':
      renderDetail(route.date);
      break;
    default:
      break;
  }
});

// ---------- Controls ----------

const search = byId<HTMLInputElement>('search');
const range = byId<HTMLSelectElement>('range');
const collectionSearch = byId<HTMLInputElement>('collection-search');
const pageSizeSelect = byId<HTMLSelectElement>('page-size');

search.addEventListener(
  'input',
  debounce(() => {
    const query = search.value.trim();
    setSearchQuery(query);
    setParams({ q: query });
  }),
);

range.addEventListener('change', () => {
  const days = Number(range.value);
  setDaysToShow(days);
  setParams({ days });
  void loadPictures();
});

collectionSearch.addEventListener(
  'input',
  debounce(() => setCollectionQuery(collectionSearch.value.trim())),
);

pageSizeSelect.addEventListener('change', () => {
  setPageSize(Number(pageSizeSelect.value));
});

byId('back-button').addEventListener('click', () => history.back());

// ---------- Keyboard shortcuts ----------

registerShortcut('/', () => {
  navigate('/gallery');
  setTimeout(() => search.focus(), 50);
}, 'Focus search');

registerShortcut('g', () => navigate('/gallery'), 'Gallery');
registerShortcut('c', () => navigate('/collection'), 'Collection');
registerShortcut('h', () => navigate('/'), 'Home');
registerShortcut('t', () => applyTheme(getTheme() === 'dark' ? 'light' : 'dark'), 'Theme');
registerShortcut('?', () => byId('shortcut-help').classList.toggle('hidden'), 'Shortcuts');

byId('shortcut-close').addEventListener('click', () => {
  byId('shortcut-help').classList.add('hidden');
});

// ---------- Global error handling ----------

window.addEventListener('error', (event) => {
  reportError(event.error, { type: 'uncaught' });
});

window.addEventListener('unhandledrejection', (event) => {
  reportError(event.reason, { type: 'unhandled-rejection' });
});

window.addEventListener('offline', () => showToast('You are offline', 'error'));
window.addEventListener('online', () => {
  showToast('Back online');
  void loadPictures();
});

// ---------- Start ----------

const settings = getSettings();
setDaysToShow(settings.defaultDays);
setPageSize(settings.defaultPageSize);
range.value = String(settings.defaultDays);
pageSizeSelect.value = String(settings.defaultPageSize);

initTheme();
initModal();
initConfirm();
initCollection();
initSettings();
initContact();
initRegister();
initShortcuts();
initRouter();

void loadPictures();
