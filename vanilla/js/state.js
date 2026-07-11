// All application state lives here — one place, so views can't disagree.
// Views READ state through getters and CHANGE it through actions.
// After any change, subscribers are notified so they can re-render.

import { FAVORITES_KEY, DEFAULT_DAYS, DEFAULT_PAGE_SIZE } from './config.js';
import { StorageError, reportError } from './errors.js';

// ---------- The state ----------
const state = {
  pictures: [],
  favorites: loadFavorites(),
  isLoading: false,
  error: null,

  // gallery
  searchQuery: '',
  daysToShow: DEFAULT_DAYS,

  storageError: null,

  // collection
  collectionQuery: '',
  sortKey: 'date',
  sortDir: 'desc',
  currentPage: 1,
  pageSize: DEFAULT_PAGE_SIZE,
};

// ---------- Subscribers (a tiny pub/sub) ----------
const listeners = new Set();

/** Register a function to run whenever state changes */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);   // returns an unsubscribe fn
}

/** Tell everyone the state changed. Views re-render themselves. */
function notify() {
  listeners.forEach(fn => fn(state));
}

/** Read-only view of the state */
export function getState() {
  return state;
}

// ---------- Persistence ----------
function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];                          // corrupted JSON → start clean
  }
}

function persistFavorites() {
  // localStorage throws when the quota is exceeded, and in private browsing
  // it can be disabled entirely. An enterprise app never assumes it works.
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(state.favorites));
  } catch (cause) {
    const error = new StorageError(cause);
    reportError(error, { favoritesCount: state.favorites.length });
    state.storageError = error.message;
    // We do NOT throw: the app keeps working in memory, the user just
    // loses persistence. Degrade, don't die.
  }
}

// ---------- Queries (derived data) ----------
export function isFavorite(date) {
  return state.favorites.some(f => f.date === date);
}

export function findFavorite(date) {
  return state.favorites.find(f => f.date === date);
}

export function findPicture(date) {
  return state.pictures.find(p => p.date === date) || findFavorite(date);
}

/** Gallery pictures, filtered by the search box */
export function getVisiblePictures() {
  if (!state.searchQuery) return state.pictures;
  const q = state.searchQuery.toLowerCase();
  return state.pictures.filter(p => p.title.toLowerCase().includes(q));
}

/** Collection rows — searched AND sorted (pure, easy to test) */
export function getFilteredFavorites() {
  let rows = state.favorites;

  if (state.collectionQuery) {
    const q = state.collectionQuery.toLowerCase();
    rows = rows.filter(f =>
      f.title.toLowerCase().includes(q) ||
      (f.notes || '').toLowerCase().includes(q) ||
      (f.tags || []).some(t => t.toLowerCase().includes(q))
    );
  }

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

// ---------- Actions (the ONLY way to change state) ----------

export function setPictures(pictures) {
  state.pictures = pictures;
  state.isLoading = false;
  state.error = null;
  notify();
}

export function addPicture(picture) {
  if (!state.pictures.some(p => p.date === picture.date)) {
    state.pictures.push(picture);
  }
  notify();
}

export function setLoading(loading) {
  state.isLoading = loading;
  notify();
}

export function setError(message) {
  state.error = message;
  state.isLoading = false;
  notify();
}

export function toggleFavorite(picture) {
  if (isFavorite(picture.date)) {
    state.favorites = state.favorites.filter(f => f.date !== picture.date);
  } else {
    state.favorites.push({
      ...picture,
      rating: 0,
      notes: '',
      tags: [],
      savedAt: new Date().toISOString(),
    });
  }
  persistFavorites();
  notify();                    // ← every view updates itself. No manual calls!
}

export function removeFavorite(date) {
  state.favorites = state.favorites.filter(f => f.date !== date);
  persistFavorites();
  notify();
}

export function updateFavorite(date, { rating, notes, tags }) {
  const fav = findFavorite(date);
  if (!fav) return;
  fav.rating = rating;
  fav.notes = notes;
  fav.tags = tags;
  persistFavorites();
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

export function setCollectionQuery(query) {
  state.collectionQuery = query;
  state.currentPage = 1;
  notify();
}

export function setSort(key) {
  if (state.sortKey === key) {
    state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
  } else {
    state.sortKey = key;
    state.sortDir = key === 'title' ? 'asc' : 'desc';
  }
  state.currentPage = 1;
  notify();
}

export function setPage(page) {
  state.currentPage = page;
  notify();
}

export function setPageSize(size) {
  state.pageSize = size;
  state.currentPage = 1;
  notify();
}
