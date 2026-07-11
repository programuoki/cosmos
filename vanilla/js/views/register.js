// Registration form (DEMO).
//
// HONEST NOTE: there is no server and no real account. This exists to teach
// the hardest form patterns:
//   - password strength (live meter)
//   - password confirmation (CROSS-FIELD validation)
//   - show/hide password
//   - a required terms checkbox
//   - "username taken" — an ASYNC check against a fake server
//
// NEVER store passwords in localStorage in a real app. We don't store it at all.

import { attachLiveValidation, setFieldError } from '../forms.js';
import {
  required, email, minLength, maxLength, matches, checked,
  checkPassword,
} from '../validation.js';
import { showToast } from '../toast.js';

const form = document.getElementById('register-form');
const submitBtn = document.getElementById('register-submit');
const successEl = document.getElementById('register-success');
const passwordInput = form.querySelector('[name="password"]');
const usernameInput = form.querySelector('[name="username"]');
const meterFill = document.getElementById('meter-fill');
const meterLabel = document.getElementById('meter-label');
const requirementsEl = document.getElementById('password-requirements');
const toggleBtns = form.querySelectorAll('.toggle-password');

let validateAll;

// Usernames a fake "server" says are taken
const TAKEN_USERNAMES = ['admin', 'nasa', 'cosmos', 'apod', 'test'];

function rules(values) {
  return {
    username: [
      required('Username'),
      minLength(3, 'Username'),
      maxLength(20, 'Username'),
      (value) => /^[a-zA-Z0-9_]+$/.test(value || '')
        ? null
        : 'Username may only contain letters, numbers and underscores.',
    ],
    email: [required('Email'), email()],
    password: [
      required('Password'),
      (value) => {
        const { errors } = checkPassword(value);
        return errors.length > 0 ? errors[0] : null;
      },
    ],
    // CROSS-FIELD: this rule reads another field's value
    confirmPassword: [
      required('Password confirmation'),
      matches(values.password, 'Passwords do not match.'),
    ],
    terms: [checked('You must accept the terms to continue.')],
  };
}

export function renderRegister() {
  successEl.classList.add('hidden');
  form.classList.remove('hidden');
}

export function initRegister() {
  validateAll = attachLiveValidation(form, rules);

  // --- live password strength meter ---
  passwordInput.addEventListener('input', () => {
    const { score, label, errors } = checkPassword(passwordInput.value);

    meterFill.style.width = `${(score / 4) * 100}%`;
    meterFill.dataset.score = String(score);
    meterLabel.textContent = passwordInput.value ? label : '';

    requirementsEl.innerHTML = '';
    const allRequirements = [
      'At least 8 characters.',
      'Mix of upper and lower case letters.',
      'At least one number.',
      'At least one symbol (!, ?, #…).',
    ];
    allRequirements.forEach(req => {
      const li = document.createElement('li');
      const met = !errors.includes(req);
      li.className = met ? 'met' : '';
      li.textContent = (met ? '✓ ' : '○ ') + req;
      requirementsEl.appendChild(li);
    });

    // If confirm-password already has a value, re-check the match live
    const confirm = form.querySelector('[name="confirmPassword"]');
    if (confirm.value) {
      setFieldError(form, 'confirmPassword',
        confirm.value === passwordInput.value ? '' : 'Passwords do not match.');
    }
  });

  // --- show / hide password ---
  toggleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const input = form.querySelector(`[name="${btn.dataset.for}"]`);
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? '👁' : '🙈';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  });

  // --- ASYNC validation: is the username taken? ---
  // Runs when the user leaves the field. This is what a real app does
  // (a debounced request to /api/username-available?u=…).
  usernameInput.addEventListener('blur', async () => {
    const value = usernameInput.value.trim();
    if (value.length < 3) return;

    usernameInput.classList.add('checking');
    const taken = await isUsernameTaken(value);
    usernameInput.classList.remove('checking');

    if (taken) {
      setFieldError(form, 'username', `"${value}" is already taken.`);
    }
  });

  // --- submit ---
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const result = validateAll();
    if (!result.ok) {
      showToast('Please fix the errors below', 'error');
      return;
    }

    // async check has to pass too
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account…';

    try {
      const taken = await isUsernameTaken(result.values.username);
      if (taken) {
        setFieldError(form, 'username', `"${result.values.username}" is already taken.`);
        showToast('That username is taken', 'error');
        return;
      }

      await fakeRegister(result.values);

      form.classList.add('hidden');
      successEl.classList.remove('hidden');
      document.getElementById('register-name').textContent = result.values.username;
      form.reset();
      meterFill.style.width = '0%';
      meterLabel.textContent = '';
      requirementsEl.innerHTML = '';
      showToast('Account created (demo)');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create account';
    }
  });
}

/** Fake "is this username free?" server call */
function isUsernameTaken(username) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve(TAKEN_USERNAMES.includes(username.toLowerCase()));
    }, 500);
  });
}

/**
 * Fake registration.
 *
 * A real one would be:
 *   await fetch('/api/register', { method: 'POST', body: JSON.stringify(values) })
 *
 * NOTE: we deliberately do NOT store the password anywhere.
 * Passwords belong on a server, hashed — never in localStorage.
 */
function fakeRegister(_values) {
  return new Promise(resolve => setTimeout(resolve, 900));
}
