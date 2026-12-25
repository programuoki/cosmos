// Settings — a REAL form: every field changes how the app behaves, and the
// values survive a reload.

import { getSettings, saveSettings } from '../settings-store.js';
import { attachLiveValidation, fillForm } from '../forms.js';
import { required, email, url, maxLength } from '../validation.js';
import { applyTheme } from '../theme.js';
import { setPageSize } from '../state.js';

const form = document.getElementById('settings-form');
const savedMessage = document.getElementById('settings-saved');
const userName = document.getElementById('user-name');       // in the menu

function rules() {
  return {
    displayName: [required('Display name'), maxLength(40, 'Display name')],
    email: [email()],            // optional, but if present it must be valid
    avatarUrl: [url()],          // optional
  };
}

function applySettings(settings) {
  userName.textContent = settings.displayName;
  applyTheme(settings.theme);
  setPageSize(settings.defaultPageSize);
}

export function initSettings() {
  const validateAll = attachLiveValidation(form, rules);

  fillForm(form, getSettings());
  applySettings(getSettings());

  form.addEventListener('submit', (e) => {
    e.preventDefault();                      // no page reload (lesson 10)
    const result = validateAll();
    savedMessage.textContent = result.ok ? 'Settings saved ✓' : 'Please fix the errors above.';
    if (!result.ok) return;

    const settings = {
      ...result.values,
      defaultDays: Number(result.values.defaultDays),          // a form gives strings
      defaultPageSize: Number(result.values.defaultPageSize),
    };
    saveSettings(settings);
    applySettings(settings);
  });
}
