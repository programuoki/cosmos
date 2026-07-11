import type { Theme } from '../types.js';
import { byId } from './dom.js';

const THEME_KEY = 'cosmos_theme';

function isTheme(value: unknown): value is Theme {
  return value === 'dark' || value === 'light';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  byId('theme-toggle').textContent = theme === 'dark' ? '🌙' : '☀️';

  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // storage disabled — the theme still applies for this session
  }
}

export function getTheme(): Theme {
  try {
    const stored: unknown = localStorage.getItem(THEME_KEY);
    return isTheme(stored) ? stored : 'dark';
  } catch {
    return 'dark';
  }
}

export function initTheme(): void {
  applyTheme(getTheme());

  byId('theme-toggle').addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });
}
