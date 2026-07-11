// A hand-rolled router built on the URL hash.
//
//   #/                  → home
//   #/gallery           → gallery
//   #/collection        → collection
//   #/apod/2026-07-11   → one picture (shareable, bookmarkable)
//
// `hashchange` fires on link clicks AND on browser back/forward,
// so the back button works for free.

import { getPath } from './url-state.js';

const routes = new Map();
let notFoundHandler = () => {};
let lastPath = null;

/** Register a route: onRoute('gallery', renderGallery) */
export function onRoute(name, handler) {
  routes.set(name, handler);
}

export function onNotFound(handler) {
  notFoundHandler = handler;
}

/** Turn the current hash into a route object.
 *  Query params are stripped here — "#/gallery?q=moon" is still the
 *  gallery route. The params are read separately (see url-state.js). */
export function parseRoute() {
  const path = getPath();
  const parts = path.split('/').filter(Boolean);

  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'gallery') return { name: 'gallery' };
  if (parts[0] === 'collection') return { name: 'collection' };
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'contact') return { name: 'contact' };
  if (parts[0] === 'register') return { name: 'register' };
  if (parts[0] === 'apod' && parts[1]) return { name: 'detail', date: parts[1] };
  return { name: 'notfound' };
}

export function getCurrentRoute() {
  return parseRoute();
}

/** Go to a path — this triggers hashchange, which runs the router */
export function navigate(path) {
  window.location.hash = path;
}

/** Run the handler for the current route */
export function handleRoute() {
  const route = parseRoute();
  const path = getPath();

  // Typing in the search box updates ?q=... in the URL. That fires
  // hashchange — but we do NOT want to re-run the whole route handler
  // (and scroll to top) on every keystroke. Only react to PATH changes.
  const pathChanged = path !== lastPath;
  lastPath = path;

  if (!pathChanged) return;

  const handler = routes.get(route.name);
  if (handler) {
    handler(route);
  } else {
    notFoundHandler(route);
  }

  window.scrollTo(0, 0);
}

export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  handleRoute();          // handle whatever route we landed on
}
