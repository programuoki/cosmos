/**
 * Registration form (DEMO — no server, no account created).
 *
 * The hardest form patterns live here:
 *   - a live password strength meter
 *   - password confirmation (cross-field)
 *   - show/hide password
 *   - a required terms checkbox
 *   - ASYNC validation ("is this username taken?")
 *
 * The password is never stored. Passwords belong on a server, hashed —
 * never in the browser.
 */

import {
  attachLiveValidation, setFieldError,
  type RulesFor, type ValidationResult, type FormValues,
} from '../lib/forms.js';
import {
  required, email, minLength, maxLength, matches, isChecked, pattern,
  checkPassword, getPasswordRequirements,
} from '../lib/validation.js';
import { showToast } from '../components/toast.js';
import { byId, queryAll, clear, el } from '../lib/dom.js';

let validateAll: (() => ValidationResult) | null = null;

const TAKEN_USERNAMES = ['admin', 'nasa', 'cosmos', 'apod', 'test'];

const rules: RulesFor = (values) => ({
  username: [
    required('Username'),
    minLength(3, 'Username'),
    maxLength(20, 'Username'),
    pattern(
      /^[a-zA-Z0-9_]+$/,
      'Username may only contain letters, numbers and underscores.',
    ),
  ],
  email: [required('Email'), email()],
  password: [
    required('Password'),
    (value: string) => {
      const [first] = checkPassword(value).errors;
      return first ?? null;
    },
  ],
  // CROSS-FIELD: this rule reads another field's value.
  confirmPassword: [
    required('Password confirmation'),
    matches(String(values['password'] ?? ''), 'Passwords do not match.'),
  ],
  terms: [isChecked('You must accept the terms to continue.')],
});

export function renderRegister(): void {
  byId('register-success').classList.add('hidden');
  byId('register-form').classList.remove('hidden');
}

export function initRegister(): void {
  const form = byId<HTMLFormElement>('register-form');
  validateAll = attachLiveValidation(form, rules);

  const password = byId<HTMLInputElement>('password');
  const confirm = byId<HTMLInputElement>('confirmPassword');

  password.addEventListener('input', () => {
    renderStrength(password.value);

    // If they've already typed a confirmation, re-check the match live.
    if (confirm.value) {
      setFieldError(
        form,
        'confirmPassword',
        confirm.value === password.value ? '' : 'Passwords do not match.',
      );
    }
  });

  // show / hide password
  queryAll<HTMLButtonElement>('.toggle-password').forEach((button) => {
    button.addEventListener('click', () => {
      const name = button.dataset['for'];
      if (name === undefined) return;

      const input = form.elements.namedItem(name);
      if (!(input instanceof HTMLInputElement)) return;

      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      button.textContent = showing ? '👁' : '🙈';
      button.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  });

  // ASYNC validation — ask the "server" whether the username is free.
  const username = byId<HTMLInputElement>('username');
  username.addEventListener('blur', () => {
    const value = username.value.trim();
    if (value.length < 3) return;

    void (async (): Promise<void> => {
      username.classList.add('checking');
      const taken = await isUsernameTaken(value);
      username.classList.remove('checking');

      if (taken) setFieldError(form, 'username', `"${value}" is already taken.`);
    })();
  });

  const submit = byId<HTMLButtonElement>('register-submit');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const result = validateAll?.();
    if (!result?.ok) {
      showToast('Please fix the errors below', 'error');
      return;
    }

    void register(form, submit, result.values);
  });
}

function renderStrength(password: string): void {
  const { score, label, errors } = checkPassword(password);

  const fill = byId('meter-fill');
  fill.style.width = `${(score / 4) * 100}%`;
  fill.dataset['score'] = String(score);

  byId('meter-label').textContent = password ? label : '';

  const list = byId('password-requirements');
  clear(list);

  getPasswordRequirements().forEach((requirement) => {
    const met = !errors.includes(requirement);
    list.append(
      el('li', {
        class: met ? 'met' : '',
        textContent: `${met ? '✓' : '○'} ${requirement}`,
      }),
    );
  });
}

async function register(
  form: HTMLFormElement,
  submit: HTMLButtonElement,
  values: FormValues,
): Promise<void> {
  submit.disabled = true;
  submit.textContent = 'Creating account…';

  try {
    const name = String(values['username']);

    if (await isUsernameTaken(name)) {
      setFieldError(form, 'username', `"${name}" is already taken.`);
      showToast('That username is taken', 'error');
      return;
    }

    await fakeRegister();

    form.classList.add('hidden');
    byId('register-success').classList.remove('hidden');
    byId('register-name').textContent = name;

    form.reset();
    byId('meter-fill').style.width = '0%';
    byId('meter-label').textContent = '';
    clear(byId('password-requirements'));

    showToast('Account created (demo)');
  } finally {
    submit.disabled = false;
    submit.textContent = 'Create account';
  }
}

function isUsernameTaken(username: string): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(TAKEN_USERNAMES.includes(username.toLowerCase())), 500);
  });
}

function fakeRegister(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 900));
}
