/**
 * Typed localStorage.
 *
 * localStorage stores strings and gives you back `string | null`. Every
 * read is therefore untrusted: the value could be missing, could be
 * corrupted JSON, could be data written by an OLDER version of your app
 * with a different shape.
 *
 * A generic wrapper makes each call site say what it expects, and forces
 * a fallback for when reality disagrees.
 */

import { StorageError } from './errors.js';

export function read<T>(key: string, fallback: T, guard?: (v: unknown) => v is T): T {
  let raw: string | null;

  try {
    raw = localStorage.getItem(key);
  } catch {
    return fallback; // private browsing can disable storage entirely
  }

  if (raw === null) return fallback;

  try {
    const parsed: unknown = JSON.parse(raw);

    // If a guard was supplied, VERIFY the shape. Old data from a previous
    // version of the app is exactly the sort of thing that slips through.
    if (guard && !guard(parsed)) return fallback;

    return parsed as T;
  } catch {
    return fallback; // corrupted JSON
  }
}

export function write<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded, or storage disabled. Degrade — don't die.
    throw new StorageError();
  }
}
