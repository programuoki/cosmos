// All application state lives here — ONE place, so views can never disagree.
// After any change, subscribers are notified and re-render themselves.
// This is the cure for lesson 15: no action re-renders views by hand anymore.

// The localStorage key. Only this module reads/writes it, so it lives here.
const FAVORITES_KEY = 'cosmos_favorites';

const state = {
  // gallery (moved here from main.js in lesson 21: home and detail need it too)
  pictures: [],
  singles: [],                     // pictures fetched one by one, from a deep link
  isLoading: false,
  error: null,
  searchQuery: '',
  daysToShow: 14,

  favorites: loadFavorites(),      // restored from localStorage on startup

  // collection (lesson 17)
  collectionQuery: '',
  sortKey: 'date',
  sortDir: 'desc',
  currentPage: 1,
  pageSize: 10,
};

// ---------- A tiny pub/sub ----------
const listeners = new Set();

/** Register a function to run whenever state changes. Returns an unsubscribe. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Tell everyone the state changed. Views re-render themselves. */
function notify() {
  listeners.forEach(fn => fn(state));
}

/** Read-only access to the state */
export function getState() {
  return state;
}

// ---------- Persistence (localStorage) ----------
function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];                     // corrupted JSON → start clean, don't crash
  }
}

function persistFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(state.favorites));
  } catch (e) {
    // Quota exceeded, or private browsing disables storage entirely.
    // Degrade, don't die: the app keeps working in memory this session.
    console.warn('Could not save favorites:', e);
  }
}

// ---------- Queries + actions (the ONLY way to change state) ----------
export function isFavorite(date) {
  return state.favorites.some(f => f.date === date);
}

export function findFavorite(date) {
  return state.favorites.find(f => f.date === date);
}

export function toggleFavorite(pic) {
  if (isFavorite(pic.date)) {
    state.favorites = state.favorites.filter(f => f.date !== pic.date);
  } else {
    state.favorites.push({ ...pic, rating: 0, notes: '', tags: [] });
  }
  persistFavorites();
  notify();                        // ← ONE call. Every view updates itself.
}

export function removeFavorite(date) {
  state.favorites = state.favorites.filter(f => f.date !== date);
  persistFavorites();
  notify();                        // no view is mentioned here. Nothing to forget.
}

/** Save what the "edit entry" dialog returned: { rating, notes, tags } */
export function updateFavorite(date, changes) {
  state.favorites = state.favorites.map(f => (f.date === date ? { ...f, ...changes } : f));
  persistFavorites();
  notify();
}

// ---------- Gallery (lesson 21) ----------

/** The pictures that pass the current search */
export function getVisiblePictures() {
  const q = state.searchQuery.toLowerCase();
  return state.pictures.filter(p => p.title.toLowerCase().includes(q));
}

/** A picture we already have, from anywhere — or undefined */
export function findPicture(date) {
  return [...state.pictures, ...state.singles, ...state.favorites].find(p => p.date === date);
}

export function setLoading() {
  state.isLoading = true;
  state.error = null;
  notify();
}

export function setPictures(pictures) {
  state.pictures = pictures;
  state.isLoading = false;
  notify();
}

export function setError(error) {
  state.error = error;
  state.isLoading = false;
  notify();
}

export function addPicture(pic) {
  state.singles.push(pic);
  notify();
}

export function setSearchQuery(query) {
  state.searchQuery = query;
  notify();
}

export function setDaysToShow(days) {
  state.daysToShow = days;
  notify();
}

// ---------- Collection: derived rows + sort actions (lesson 17) ----------

/** Collection rows — searched AND sorted. Pure enough to unit-test. */
export function getFilteredFavorites() {
  let rows = state.favorites;

  // search across title, notes and tags
  if (state.collectionQuery) {
    const q = state.collectionQuery.toLowerCase();
    rows = rows.filter(f =>
      f.title.toLowerCase().includes(q) ||
      (f.notes || '').toLowerCase().includes(q) ||
      (f.tags || []).some(t => t.toLowerCase().includes(q))
    );
  }

  // [...rows] makes a COPY first. Array.sort() sorts IN PLACE — sorting
  // state.favorites directly would reorder the STORED data (and what we then
  // write to localStorage). Always sort a copy.
  return [...rows].sort((a, b) => {
    let av, bv;
    if (state.sortKey === 'title')       { av = a.title.toLowerCase(); bv = b.title.toLowerCase(); }
    else if (state.sortKey === 'rating') { av = a.rating || 0;         bv = b.rating || 0; }
    else                                  { av = a.date;                bv = b.date; }

    if (av < bv) return state.sortDir === 'asc' ? -1 : 1;
    if (av > bv) return state.sortDir === 'asc' ? 1 : -1;
    return 0;
  });
}

/** Click a column: same column again toggles direction; a new column resets it. */
export function setSort(key) {
  if (state.sortKey === key) {
    state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
  } else {
    state.sortKey = key;
    state.sortDir = key === 'title' ? 'asc' : 'desc';   // sensible default per column
  }
  state.currentPage = 1;     // a new sort → back to page 1
  notify();
}

export function setPage(page) {
  state.currentPage = page;
  notify();
}

export function setCollectionQuery(query) {
  state.collectionQuery = query;
  state.currentPage = 1;     // fewer rows → the old page may not exist
  notify();
}

export function setPageSize(size) {
  state.pageSize = size;
  state.currentPage = 1;
  notify();
}
