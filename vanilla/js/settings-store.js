// The user's settings: read from localStorage, saved to localStorage.

const SETTINGS_KEY = 'cosmos_settings';

export const DEFAULT_SETTINGS = {
  displayName: 'Explorer',
  email: '',
  avatarUrl: '',
  theme: 'dark',
  defaultDays: 14,
  defaultPageSize: 10,
};

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    // Merge: a setting we add later gets its default value for old users too.
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.warn('Could not save settings:', e);   // same guard as in lesson 16
  }
}
