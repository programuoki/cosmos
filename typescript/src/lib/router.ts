/**
 * The router.
 *
 * The Route type is a discriminated union, so a handler for the 'detail'
 * route receives a route that is KNOWN to have a `date`. In the vanilla
 * version, `route.date` was `undefined` on every route except detail — and
 * nothing warned you if you read it on the wrong one.
 */

import type { Route, RouteName } from '../types.js';

type Handler = (route: Route) => void;

const handlers = new Map<RouteName, Handler>();
let lastPath: string | null = null;

export function onRoute(name: RouteName, handler: Handler): void {
  handlers.set(name, handler);
}

/** The hash without its query string: "#/gallery?q=moon" → "/gallery" */
export function getPath(): string {
  const hash = window.location.hash.slice(1) || '/';
  const queryIndex = hash.indexOf('?');
  return queryIndex === -1 ? hash : hash.slice(0, queryIndex);
}

export function parseRoute(): Route {
  const parts = getPath().split('/').filter(Boolean);
  const [first, second] = parts;

  if (first === undefined) return { name: 'home' };

  switch (first) {
    case 'gallery':
      return { name: 'gallery' };
    case 'collection':
      return { name: 'collection' };
    case 'settings':
      return { name: 'settings' };
    case 'contact':
      return { name: 'contact' };
    case 'register':
      return { name: 'register' };
    case 'apod':
      // `second` is `string | undefined` thanks to noUncheckedIndexedAccess.
      // The compiler MAKES us handle the "#/apod" with no date case.
      return second === undefined
        ? { name: 'notfound' }
        : { name: 'detail', date: second };
    default:
      return { name: 'notfound' };
  }
}

export function navigate(path: string): void {
  window.location.hash = path;
}

function handleRoute(): void {
  const route = parseRoute();
  const path = getPath();

  // Typing in the search box rewrites ?q=… which fires hashchange. We do
  // NOT want to re-run the route handler (and scroll to top) per keystroke.
  if (path === lastPath) return;
  lastPath = path;

  const handler = handlers.get(route.name);
  handler?.(route);

  window.scrollTo(0, 0);
}

export function initRouter(): void {
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}

// ---------- Query params ----------

export function getParams(): Record<string, string> {
  const hash = window.location.hash.slice(1);
  const queryIndex = hash.indexOf('?');
  if (queryIndex === -1) return {};

  return Object.fromEntries(new URLSearchParams(hash.slice(queryIndex + 1)));
}

export function setParams(updates: Record<string, string | number | null>): void {
  const hash = window.location.hash.slice(1);
  const queryIndex = hash.indexOf('?');
  const path = queryIndex === -1 ? hash : hash.slice(0, queryIndex);

  const params = new URLSearchParams(
    queryIndex === -1 ? '' : hash.slice(queryIndex + 1),
  );

  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === '') {
      params.delete(key);
    } else {
      params.set(key, String(value));
    }
  }

  const query = params.toString();

  // replaceState, not `location.hash = …` — otherwise every keystroke of a
  // search pushes a history entry and the back button becomes useless.
  history.replaceState(null, '', `#${query ? `${path}?${query}` : path}`);
}
