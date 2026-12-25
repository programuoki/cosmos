// Application state — compare to the vanilla dozen loose `let` variables.
// Nothing there tied them together; here the shape is one typed object.

import type { AppState, Apod, LoadStatus, SavedPicture, SortKey } from './types.js';
import { assertNever, toDateParam } from './lib/utils.js';

const SAVED_KEY = 'cosmos_saved';    // a new key: the saved shape is new too

const state: AppState = {
  pictures: [],
  singles: [],
  saved: loadSaved(),
  status: { state: 'idle' },
  searchQuery: '',
  daysToShow: 14,
  collectionQuery: '',
  sortKey: 'date',
  sortDirection: 'desc',
  currentPage: 1,
  pageSize: 10,
};

/**
 * Readonly<AppState> means callers can READ the state but never ASSIGN to it.
 * The ONLY way to change state is through the actions below. A view that tried
 * `getState().pictures = []` would not compile.
 */
export function getState(): Readonly<AppState> {
  return state;
}

/** localStorage is a boundary too: what we read back is `unknown` until we check it. */
function loadSaved(): SavedPicture[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(SAVED_KEY) ?? '[]');
    return Array.isArray(data) ? data.filter(isSavedPicture) : [];
  } catch {
    return [];                       // broken JSON → start empty (lesson 16)
  }
}

function isSavedPicture(value: unknown): value is SavedPicture {
  if (typeof value !== 'object' || value === null) return false;
  const s = value as Record<string, unknown>;
  return typeof s['picture'] === 'object' && typeof s['rating'] === 'number'
    && typeof s['notes'] === 'string' && Array.isArray(s['tags']);
}

function persist(): void {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(state.saved));
  } catch (error) {
    console.warn('Could not save the collection:', error);
  }
}

type Listener = (state: Readonly<AppState>) => void;
const listeners = new Set<Listener>();

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener(state));
}

// ---------- Questions the views ask ----------

export function findSaved(date: string): SavedPicture | undefined {
  return state.saved.find((s) => s.picture.date === date);
}

export function isSaved(date: string): boolean {
  return findSaved(date) !== undefined;
}

export function findPicture(date: string): Apod | undefined {
  return [...state.pictures, ...state.singles].find((p) => p.date === date)
    ?? findSaved(date)?.picture;
}

export function getVisiblePictures(): Apod[] {
  const q = state.searchQuery.toLowerCase();
  return state.pictures.filter((p) => p.title.toLowerCase().includes(q));
}

export function getFilteredSaved(): SavedPicture[] {
  const q = state.collectionQuery.toLowerCase();
  const rows = state.saved.filter((s) =>
    [s.picture.title, s.notes, ...s.tags].some((text) => text.toLowerCase().includes(q)));

  const dir = state.sortDirection === 'asc' ? 1 : -1;
  return rows.sort((a, b) => {       // filter() made a new array, so state is untouched
    switch (state.sortKey) {
      case 'title':  return a.picture.title.localeCompare(b.picture.title) * dir;
      case 'date':   return a.picture.date.localeCompare(b.picture.date) * dir;
      case 'rating': return (a.rating - b.rating) * dir;
      default:       return assertNever(state.sortKey);
    }
  });
}

// ---------- Actions (the only way to change state) ----------

export function setPictures(pictures: Apod[]): void {
  state.pictures = pictures;
  state.status = { state: 'loaded' };
  notify();
}

/** The status union means you cannot be loading AND errored at once. */
export function setStatus(status: LoadStatus): void {
  state.status = status;
  notify();
}

export function setSort(key: SortKey): void {
  if (state.sortKey === key) {
    state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
  } else {
    state.sortKey = key;
    state.sortDirection = key === 'title' ? 'asc' : 'desc';
  }
  state.currentPage = 1;
  notify();
}

export function addPicture(picture: Apod): void {
  state.singles.push(picture);
  notify();
}

export function toggleSaved(picture: Apod): void {
  if (isSaved(picture.date)) {
    removeSaved(picture.date);
    return;
  }
  state.saved.push({
    picture, rating: 0, notes: '', tags: [], savedAt: toDateParam(new Date()),
  });
  persist();
  notify();
}

export function removeSaved(date: string): void {
  state.saved = state.saved.filter((s) => s.picture.date !== date);
  persist();
  notify();
}

/** Pick: the dialog may change these three fields and nothing else. */
export function updateSaved(
  date: string,
  changes: Pick<SavedPicture, 'rating' | 'notes' | 'tags'>,
): void {
  state.saved = state.saved.map((s) => (s.picture.date === date ? { ...s, ...changes } : s));
  persist();
  notify();
}

export function setSearchQuery(query: string): void {
  state.searchQuery = query;
  notify();
}

export function setDaysToShow(days: number): void {
  state.daysToShow = days;
  notify();
}

export function setCollectionQuery(query: string): void {
  state.collectionQuery = query;
  state.currentPage = 1;
  notify();
}

export function setPage(page: number): void {
  state.currentPage = page;
  notify();
}

export function setPageSize(size: number): void {
  state.pageSize = size;
  state.currentPage = 1;
  notify();
}
