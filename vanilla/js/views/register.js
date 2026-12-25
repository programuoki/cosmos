// Registration (DEMO). Teaches the hardest form patterns: password strength,
// confirmation matching (cross-field, re-checked live), a required terms
// checkbox, and ASYNC validation (is the username taken?).
//
// The password is NEVER stored — passwords belong on a server, hashed, never
// in the browser. We don't store it at all.

import { attachLiveValidation, setFieldError } from '../forms.js';
import {
  required, email, minLength, maxLength, matches, checked,
  checkPassword, PASSWORD_RULES,
} from '../validation.js';
import { showToast } from '../toast.js';

const form = document.getElementById('register-form');
const submitBtn = document.getElementById('register-submit');
const passwordInput = form.querySelector('[name="password"]');
const confirmInput = form.querySelector('[name="confirmPassword"]');
const usernameInput = form.querySelector('[name="username"]');
const meterFill = document.getElementById('meter-fill');
const meterLabel = document.getElementById('meter-label');
const requirementsEl = document.getElementById('password-requirements');

const TAKEN_USERNAMES = ['admin', 'nasa', 'cosmos', 'apod', 'test'];   // a fake "server"

function rules(values) {
  return {
    username: [required('Username'), minLength(3, 'Username'), maxLength(20, 'Username')],
    email: [required('Email'), email()],
    password: [required('Password'), (v) => checkPassword(v).errors[0] || null],
    // CROSS-FIELD: this rule reads ANOTHER field's value
    confirmPassword: [required('Password confirmation'), matches(values.password, 'Passwords do not match.')],
    terms: [checked('You must accept the terms to continue.')],
  };
}

function renderStrength() {
  const { score, label, errors } = checkPassword(passwordInput.value);
  meterFill.style.width = `${(score / 4) * 100}%`;
  meterFill.dataset.score = String(score);          // the CSS picks the colour
  meterLabel.textContent = passwordInput.value ? label : '';

  requirementsEl.innerHTML = '';
  PASSWORD_RULES.forEach(rule => {
    const met = !errors.includes(rule);
    const li = document.createElement('li');
    li.className = met ? 'met' : '';
    li.textContent = `${met ? '✓' : '○'} ${rule}`;
    requirementsEl.appendChild(li);
  });
}

export function initRegister() {
  const validateAll = attachLiveValidation(form, rules);
  renderStrength();

  // --- live password strength + live confirm-match ---
  passwordInput.addEventListener('input', () => {
    renderStrength();

    // If confirm already has a value, re-check the match on every keystroke
    if (confirmInput.value) {
      setFieldError(form, 'confirmPassword',
        confirmInput.value === passwordInput.value ? '' : 'Passwords do not match.');
    }
  });

  // --- ASYNC validation: is the username taken? (real app: a debounced request) ---
  usernameInput.addEventListener('blur', async () => {
    const value = usernameInput.value.trim();
    if (value.length < 3) return;
    usernameInput.classList.add('checking');           // a moving stripe while waiting
    const taken = await isUsernameTaken(value);
    usernameInput.classList.remove('checking');
    if (taken) setFieldError(form, 'username', `"${value}" is already taken.`);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const result = validateAll();
    if (!result.ok) { showToast('Please fix the errors below', 'error'); return; }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account…';
    try {
      // The async check must pass here too: blur may not have finished yet.
      const { username } = result.values;
      if (await isUsernameTaken(username.trim())) {
        setFieldError(form, 'username', `"${username}" is already taken.`);
        return;
      }
      // A real app would now POST the values. We only say hello — and the
      // password disappears together with the form.
      form.reset();
      form.classList.add('hidden');
      document.getElementById('register-name').textContent = username;
      document.getElementById('register-success').classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create account';
    }
  });
}

/** Fake "is this username free?" — a real one hits your server. */
function isUsernameTaken(username) {
  return new Promise(resolve =>
    setTimeout(() => resolve(TAKEN_USERNAMES.includes(username.toLowerCase())), 500));
}
