import type { Settings } from '../types.js';
import { read, write } from './storage.js';

const SETTINGS_KEY = 'cosmos_settings';

export const DEFAULT_SETTINGS: Settings = {
  displayName: 'Explorer',
  email: '',
  avatarUrl: '',
  bio: '',
  theme: 'dark',
  defaultDays: 14,
  defaultPageSize: 10,
  confirmBeforeRemove: true,
};

export function getSettings(): Settings {
  // Spread the defaults first: a settings object saved by an older version
  // of the app may be missing keys we've since added.
  return { ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(SETTINGS_KEY, {}) };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings);
}
