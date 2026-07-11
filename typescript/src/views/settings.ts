import type { Settings, Theme } from '../types.js';
import { getSettings, saveSettings, DEFAULT_SETTINGS } from '../lib/settings-store.js';
import { attachLiveValidation, fillForm, trackDirty, type RulesFor, type ValidationResult } from '../lib/forms.js';
import { required, email, url, maxLength } from '../lib/validation.js';
import { showToast } from '../components/toast.js';
import { applyTheme } from '../lib/theme.js';
import { byId, clear, el } from '../lib/dom.js';
import { setDaysToShow, setPageSize } from '../state.js';

let validateAll: (() => ValidationResult) | null = null;
let dirty: { reset: () => void } | null = null;

const rules: RulesFor = () => ({
  displayName: [required('Display name'), maxLength(40, 'Display name')],
  email: [email()],
  avatarUrl: [url()],
  bio: [maxLength(160, 'Bio')],
});

export function renderSettings(): void {
  const form = byId<HTMLFormElement>('settings-form');
  fillForm(form, getSettings());
  updateAvatarPreview();
  dirty?.reset();
}

function updateAvatarPreview(): void {
  const form = byId<HTMLFormElement>('settings-form');
  const field = form.elements.namedItem('avatarUrl');
  const preview = byId('avatar-preview');

  if (!(field instanceof HTMLInputElement)) return;

  clear(preview);

  const value = field.value.trim();
  if (!value) {
    preview.append(el('span', { class: 'muted', textContent: 'No avatar' }));
    return;
  }

  const img = el('img', { src: value, alt: 'Avatar preview' });
  img.onerror = (): void => {
    clear(preview);
    preview.append(el('span', { class: 'muted', textContent: 'Could not load' }));
  };
  preview.append(img);
}

function isTheme(value: unknown): value is Theme {
  return value === 'dark' || value === 'light';
}

export function initSettings(): void {
  const form = byId<HTMLFormElement>('settings-form');

  validateAll = attachLiveValidation(form, rules);

  dirty = trackDirty(form, (isDirty) => {
    byId('settings-dirty').classList.toggle('hidden', !isDirty);
  });

  const avatarField = form.elements.namedItem('avatarUrl');
  if (avatarField instanceof HTMLInputElement) {
    avatarField.addEventListener('input', updateAvatarPreview);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const result = validateAll?.();
    if (!result?.ok) {
      showToast('Please fix the errors below', 'error');
      return;
    }

    const values = result.values;
    const theme = values['theme'];

    const settings: Settings = {
      displayName: String(values['displayName'] ?? ''),
      email: String(values['email'] ?? ''),
      avatarUrl: String(values['avatarUrl'] ?? ''),
      bio: String(values['bio'] ?? ''),
      theme: isTheme(theme) ? theme : 'dark',
      defaultDays: Number(values['defaultDays']),
      defaultPageSize: Number(values['defaultPageSize']),
      confirmBeforeRemove: Boolean(values['confirmBeforeRemove']),
    };

    saveSettings(settings);
    applyTheme(settings.theme);
    setDaysToShow(settings.defaultDays);
    setPageSize(settings.defaultPageSize);

    dirty?.reset();
    showToast('Settings saved');
  });

  byId('settings-reset').addEventListener('click', () => {
    fillForm(form, DEFAULT_SETTINGS);
    updateAvatarPreview();
    saveSettings(DEFAULT_SETTINGS);
    applyTheme(DEFAULT_SETTINGS.theme);
    dirty?.reset();
    showToast('Settings reset to defaults');
  });
}
