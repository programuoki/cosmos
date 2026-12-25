// Dark / light theme. style.css does the work: it has a second set of colours
// for [data-theme="light"]. We only change one attribute on <html>.

import { getSettings, saveSettings } from './settings-store.js';

const themeToggle = document.getElementById('theme-toggle');

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '🌙' : '☀️';
  document.getElementById('theme').value = theme;     // the settings form shows it too
  saveSettings({ ...getSettings(), theme });
}

export function toggleTheme() {
  applyTheme(getSettings().theme === 'dark' ? 'light' : 'dark');
}

export function initTheme() {
  applyTheme(getSettings().theme);
  themeToggle.addEventListener('click', toggleTheme);
}
