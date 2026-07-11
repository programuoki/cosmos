// Settings persistence + applying them to the app.

const SETTINGS_KEY = 'cosmos_settings';

export const DEFAULT_SETTINGS = {
  displayName: 'Explorer',
  email: '',
  avatarUrl: '',
  bio: '',
  theme: 'dark',
  defaultDays: 14,
  defaultPageSize: 10,
  confirmBeforeRemove: true,
};

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw
      ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }   // merge, so new keys get defaults
      : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
