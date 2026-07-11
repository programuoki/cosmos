// Putting state in the URL.
//
// Right now, if you search for "moon" and send someone the link, they see
// an unfiltered gallery. The search lives only in a JS variable, so it dies
// with the page.
//
// Real apps put shareable state in the URL:  #/gallery?q=moon&days=30
// Then a link captures exactly what you were looking at, the back button
// steps through your searches, and a refresh doesn't lose your filters.
//
// URLSearchParams does the parsing for you — never split on "&" by hand.

/** Read the query part of the hash: "#/gallery?q=moon" → { q: "moon" } */
export function getParams() {
  const hash = window.location.hash.slice(1);
  const queryIndex = hash.indexOf('?');
  if (queryIndex === -1) return {};

  const params = new URLSearchParams(hash.slice(queryIndex + 1));
  return Object.fromEntries(params.entries());
}

/** Update the query without adding a new history entry (replaceState) */
export function setParams(updates) {
  const hash = window.location.hash.slice(1);
  const queryIndex = hash.indexOf('?');
  const path = queryIndex === -1 ? hash : hash.slice(0, queryIndex);

  const params = new URLSearchParams(
    queryIndex === -1 ? '' : hash.slice(queryIndex + 1)
  );

  for (const [key, value] of Object.entries(updates)) {
    if (value === '' || value === null || value === undefined) {
      params.delete(key);              // empty → drop it, keep URLs clean
    } else {
      params.set(key, String(value));
    }
  }

  const query = params.toString();
  const newHash = query ? `${path}?${query}` : path;

  // replaceState, NOT location.hash = ... — otherwise every keystroke of a
  // search would push a new history entry and the back button would be useless.
  history.replaceState(null, '', `#${newHash}`);
}

/** Strip the query — used when the router compares routes */
export function getPath() {
  const hash = window.location.hash.slice(1) || '/';
  const queryIndex = hash.indexOf('?');
  return queryIndex === -1 ? hash : hash.slice(0, queryIndex);
}
