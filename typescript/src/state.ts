/**
 * Application state.
 *
 * Compare this to the vanilla version, where state was a dozen loose
 * `let` variables. Nothing tied them together, nothing described their
 * shape, and nothing stopped you assigning nonsense.
 */

import type {
  AppState, Apod, SavedPicture, Rating, SortKey, LoadStatus,
} from './types.js';
import { read, write } from './lib/storage.js';
import { reportError } from './lib/errors.js';

const FAVORITES_KEY = 'cosmos_favorites';

/** Runtime check that saved data really is what we think it is. */
function isSavedPicture(value: unknown): value is SavedPicture {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['picture'] === 'object' &&
    v['picture'] !== null &&
    typeof v['rating'] === 'number' &&
    typeof v['notes'] === 'string' &&
    Array.isArray(v['tags'])
  );
}

function isSavedList(value: unknown): value is SavedPicture[] {
  return Array.isArray(value) && value.every(isSavedPicture);
}

const state: AppState = {
  pictures: [],
  saved: read<SavedPicture[]>(FAVORITES_KEY, [], isSavedList),
  status: { state: 'idle' },
  searchQuery: '',
  daysToShow: 14,
  collectionQuery: '',
  sortKey: 'date',
  sortDirection: 'desc',
  currentPage: 1,
  pageSize: 10,
};

/** Readonly<T> means callers can read the state but never assign to it.
 *  The ONLY way to change state is through the actions below. */
export function getState(): Readonly<AppState> {
  return state;
}

// ---------- Subscriptions ----------

type Listener = (state: Readonly<AppState>) => void;
const listeners = new Set<Listener>();

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener(state));
}

function persist(): void {
  try {
    write(FAVORITES_KEY, state.saved);
  } catch (error) {
    reportError(error, { savedCount: state.saved.length });
    // The app keeps working in memory; only persistence is lost.
  }
}

// ---------- Queries ----------

export function isSaved(date: string): boolean {
  return state.saved.some((s) => s.picture.date === date);
}

export function findSaved(date: string): SavedPicture | undefined {
  return state.saved.find((s) => s.picture.date === date);
}

export function findPicture(date: string): Apod | undefined {
  return (
    state.pictures.find((p) => p.date === date) ?? findSaved(date)?.picture
  );
}

export function getVisiblePictures(): Apod[] {
  const query = state.searchQuery.toLowerCase();
  if (!query) return state.pictures;
  return state.pictures.filter((p) => p.title.toLowerCase().includes(query));
}

export function getFilteredSaved(): SavedPicture[] {
  let rows = state.saved;

  const query = state.collectionQuery.toLowerCase();
  if (query) {
    rows = rows.filter(
      (s) =>
        s.picture.title.toLowerCase().includes(query) ||
        s.notes.toLowerCase().includes(query) ||
        s.tags.some((t) => t.toLowerCase().includes(query)),
    );
  }

  return [...rows].sort((a, b) => {
    const dir = state.sortDirection === 'asc' ? 1 : -1;

    switch (state.sortKey) {
      case 'title':
        return a.picture.title.localeCompare(b.picture.title) * dir;
      case 'rating':
        return (a.rating - b.rating) * dir;
      case 'date':
        return a.picture.date.localeCompare(b.picture.date) * dir;
      // No `default` needed: SortKey has exactly three members, and
      // the compiler knows we've covered them all. Add a fourth to the
      // type and this switch becomes a compile error until you handle it.
    }
  });
}

// ---------- Actions ----------

export function setPictures(pictures: Apod[]): void {
  state.pictures = pictures;
  state.status = { state: 'loaded' };
  notify();
}

export function addPicture(picture: Apod): void {
  if (!state.pictures.some((p) => p.date === picture.date)) {
    state.pictures.push(picture);
  }
  notify();
}

/** The status union means you cannot be loading AND errored at once. */
export function setStatus(status: LoadStatus): void {
  state.status = status;
  notify();
}

export function toggleSaved(picture: Apod): void {
  if (isSaved(picture.date)) {
    state.saved = state.saved.filter((s) => s.picture.date !== picture.date);
  } else {
    state.saved.push({
      picture,
      rating: 0,
      notes: '',
      tags: [],
      savedAt: new Date().toISOString(),
    });
  }
  persist();
  notify();
}

export function removeSaved(date: string): void {
  state.saved = state.saved.filter((s) => s.picture.date !== date);
  persist();
  notify();
}

export function updateSaved(
  date: string,
  updates: { rating: Rating; notes: string; tags: string[] },
): void {
  const saved = findSaved(date);
  if (!saved) return;

  saved.rating = updates.rating;
  saved.notes = updates.notes;
  saved.tags = updates.tags;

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

export function setPage(page: number): void {
  state.currentPage = page;
  notify();
}

export function setPageSize(size: number): void {
  state.pageSize = size;
  state.currentPage = 1;
  notify();
}
