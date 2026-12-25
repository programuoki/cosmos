// Putting shareable state in the URL: #/gallery?q=moon&days=25
//
// Right now, if you search for "moon" and send someone the link, they see an
// unfiltered gallery — the search lives only in a JS variable and dies with the
// page. In the URL, a link captures exactly what you were looking at, and a
// refresh keeps your filters.
//
// URLSearchParams does the parsing for you — never split on "&" by hand.

/** Read the query part of the hash: "#/gallery?q=moon" → { q: "moon" } */
export function getParams() {
  const hash = window.location.hash.slice(1);
  const i = hash.indexOf('?');
  if (i === -1) return {};
  return Object.fromEntries(new URLSearchParams(hash.slice(i + 1)).entries());
}

/** Update the query WITHOUT adding a history entry. */
export function setParams(updates) {
  const hash = window.location.hash.slice(1);
  const i = hash.indexOf('?');
  const path = i === -1 ? hash : hash.slice(0, i);
  const params = new URLSearchParams(i === -1 ? '' : hash.slice(i + 1));

  for (const [key, value] of Object.entries(updates)) {
    if (value === '' || value == null) params.delete(key);   // empty → drop, keep URLs clean
    else params.set(key, String(value));
  }

  const query = params.toString();
  // replaceState, NOT `location.hash = ...` — otherwise every keystroke of a
  // search would push a new history entry and the back button would be useless.
  history.replaceState(null, '', `#${query ? `${path}?${query}` : path}`);
}

/** Strip the query — the router compares PATHS, not queries. */
export function getPath() {
  const hash = window.location.hash.slice(1) || '/';
  const i = hash.indexOf('?');
  return i === -1 ? hash : hash.slice(0, i);
}
