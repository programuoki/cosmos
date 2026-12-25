// A hand-rolled router built on the URL hash.
//   #/                → home
//   #/gallery         → gallery
//   #/collection      → collection
//   #/apod/2026-07-11 → one picture (shareable, bookmarkable)
//
// `hashchange` fires on link clicks AND on browser back/forward, so the back
// button works for free — we never wire it up ourselves.

import { getPath } from './url-state.js';

const routes = new Map();
let notFoundHandler = () => {};
let lastPath = null;

export function onRoute(name, handler) { routes.set(name, handler); }
export function onNotFound(handler) { notFoundHandler = handler; }

/** Turn the current hash into a route object. Query params (?q=…) are stripped
 *  here — "#/gallery?q=moon" is still the gallery route. */
export function parseRoute() {
  const parts = getPath().split('/').filter(Boolean);
  if (parts.length === 0)                     return { name: 'home' };
  if (parts[0] === 'gallery')                 return { name: 'gallery' };
  if (parts[0] === 'collection')              return { name: 'collection' };
  if (parts[0] === 'settings')                return { name: 'settings' };
  if (parts[0] === 'contact')                 return { name: 'contact' };
  if (parts[0] === 'register')                return { name: 'register' };
  if (parts[0] === 'apod' && parts[1])        return { name: 'detail', date: parts[1] };
  return { name: 'notfound' };
}

export function getCurrentRoute() { return parseRoute(); }

/** Go to a path — sets the hash, which fires hashchange, which runs the router. */
export function navigate(path) { window.location.hash = path; }

function handleRoute() {
  const route = parseRoute();
  const path = getPath();

  // The query can change while the PATH stays: search for "moon", then click
  // "Gallery" in the menu (#/gallery?q=moon → #/gallery). Only re-run the handler
  // (and scroll to top) on a real path change.
  if (path === lastPath) return;
  lastPath = path;

  (routes.get(route.name) || notFoundHandler)(route);
  window.scrollTo(0, 0);
}

export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  handleRoute();          // handle whatever route we first landed on
}
