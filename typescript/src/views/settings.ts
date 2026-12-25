// Settings — a REAL form: every field changes how the app behaves, and the
// values survive a reload.

import { byId } from '../lib/utils.js';
import { getSettings, saveSettings, DEFAULT_SETTINGS } from '../settings-store.js';
import { attachLiveValidation, fillForm } from '../forms.js';
import { required, email, url, maxLength } from '../validation.js';
import { applyTheme } from '../theme.js';
import { setPageSize } from '../state.js';

const form = byId('settings-form') as HTMLFormElement;
const savedMessage = byId('settings-saved');
const userName = byId('user-name');       // in the menu

function rules() {
  return {
    displayName: [required('Display name'), maxLength(40, 'Display name')],
    email: [email()],            // optional, but if present it must be valid
    avatarUrl: [url()],          // optional
  };
}

function applySettings(settings: typeof DEFAULT_SETTINGS): void {
  userName.textContent = settings.displayName;
  applyTheme(settings.theme);
  setPageSize(settings.defaultPageSize);
}

export function initSettings(): void {
  const validateAll = attachLiveValidation(form, rules);

  fillForm(form, getSettings());
  applySettings(getSettings());

  form.addEventListener('submit', (e) => {
    e.preventDefault();                      // no page reload (lesson 10)
    const result = validateAll();
    savedMessage.textContent = result.ok ? 'Settings saved ✓' : 'Please fix the errors above.';
    if (!result.ok) return;

    const values = result.values as typeof DEFAULT_SETTINGS;
    const settings = {
      ...values,
      defaultDays: Number(values.defaultDays),          // a form gives strings
      defaultPageSize: Number(values.defaultPageSize),
    };
    saveSettings(settings);
    applySettings(settings);
  });
}
