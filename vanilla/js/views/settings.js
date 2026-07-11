// Settings — a REAL form. Every field actually changes how the app behaves,
// and the values persist to localStorage.
//
// Validation style: LIVE (validate on blur, re-validate while fixing).

import { getSettings, saveSettings, DEFAULT_SETTINGS } from '../settings-store.js';
import { attachLiveValidation, fillForm, trackDirty } from '../forms.js';
import { required, email, url, maxLength } from '../validation.js';
import { showToast } from '../toast.js';
import { applyTheme } from '../theme.js';

const form = document.getElementById('settings-form');
const avatarPreview = document.getElementById('avatar-preview');
const dirtyBadge = document.getElementById('settings-dirty');
const resetBtn = document.getElementById('settings-reset');

let validateAll;
let dirty;

// The rules for this form. A function, because some rules can depend
// on other values (not needed here, but the contact form uses it).
function rules() {
  return {
    displayName: [required('Display name'), maxLength(40, 'Display name')],
    email: [email()],                    // optional, but must be valid if present
    avatarUrl: [url()],                  // optional
    bio: [maxLength(160, 'Bio')],
  };
}

export function renderSettings() {
  fillForm(form, getSettings());
  updateAvatarPreview();
  dirty?.reset();
}

function updateAvatarPreview() {
  const value = form.querySelector('[name="avatarUrl"]').value.trim();
  if (value) {
    avatarPreview.innerHTML = '';
    const img = document.createElement('img');
    img.src = value;
    img.alt = 'Avatar preview';
    img.onerror = () => {
      avatarPreview.innerHTML = '<span class="muted">Could not load image</span>';
    };
    avatarPreview.appendChild(img);
  } else {
    avatarPreview.innerHTML = '<span class="muted">No avatar</span>';
  }
}

export function initSettings() {
  validateAll = attachLiveValidation(form, rules);

  dirty = trackDirty(form, (isDirty) => {
    dirtyBadge.classList.toggle('hidden', !isDirty);
  });

  // live avatar preview
  form.querySelector('[name="avatarUrl"]').addEventListener('input', updateAvatarPreview);

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const result = validateAll();
    if (!result.ok) {
      showToast('Please fix the errors below', 'error');
      return;
    }

    const settings = {
      ...result.values,
      defaultDays: Number(result.values.defaultDays),
      defaultPageSize: Number(result.values.defaultPageSize),
    };

    saveSettings(settings);
    applyTheme(settings.theme);
    dirty.reset();
    showToast('Settings saved');
  });

  resetBtn.addEventListener('click', () => {
    fillForm(form, DEFAULT_SETTINGS);
    updateAvatarPreview();
    saveSettings(DEFAULT_SETTINGS);
    applyTheme(DEFAULT_SETTINGS.theme);
    dirty.reset();
    showToast('Settings reset to defaults');
  });
}
