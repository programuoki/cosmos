// Shared form helpers: showing errors, live validation, dirty tracking.
// Used by the settings, contact, and register forms.

import { validateFields, hasErrors } from './validation.js';

/** Show an error message under a field, and mark the input invalid */
export function setFieldError(form, field, message) {
  const input = form.querySelector(`[name="${field}"]`);
  const errorEl = form.querySelector(`[data-error-for="${field}"]`);

  if (errorEl) errorEl.textContent = message || '';

  if (input) {
    input.classList.toggle('invalid', Boolean(message));
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }
}

/** Clear every error in a form */
export function clearErrors(form) {
  form.querySelectorAll('[data-error-for]').forEach(el => (el.textContent = ''));
  form.querySelectorAll('.invalid').forEach(el => {
    el.classList.remove('invalid');
    el.setAttribute('aria-invalid', 'false');
  });
}

/** Paint all errors at once */
export function showErrors(form, errors) {
  clearErrors(form);
  for (const [field, message] of Object.entries(errors)) {
    setFieldError(form, field, message);
  }

  // focus the first invalid field — good for keyboard + screen readers
  const firstField = Object.keys(errors)[0];
  if (firstField) {
    form.querySelector(`[name="${firstField}"]`)?.focus();
  }
}

/** Read a form's values into a plain object (checkboxes → booleans) */
export function readForm(form) {
  const values = {};

  form.querySelectorAll('input, textarea, select').forEach(el => {
    if (!el.name) return;
    values[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  });

  return values;
}

/** Fill a form from an object */
export function fillForm(form, values) {
  for (const [name, value] of Object.entries(values)) {
    const el = form.querySelector(`[name="${name}"]`);
    if (!el) continue;
    if (el.type === 'checkbox') {
      el.checked = Boolean(value);
    } else {
      el.value = value ?? '';
    }
  }
}

/**
 * Attach LIVE validation.
 *
 * The progression we teach:
 *   1. First, validate only on submit  (simple, but the user finds out late)
 *   2. Then, validate a field on BLUR  (as soon as they leave it)
 *   3. Once a field has an error, re-validate it on every keystroke,
 *      so the error clears the moment they fix it.
 *
 * That last rule matters: validating on every keystroke from the start is
 * annoying ("Email is invalid" while you're still typing the first letter).
 */
export function attachLiveValidation(form, getRules) {
  const touched = new Set();

  form.querySelectorAll('input, textarea, select').forEach(el => {
    if (!el.name) return;

    // Leaving a field marks it "touched" → validate it
    el.addEventListener('blur', () => {
      touched.add(el.name);
      validateField(el.name);
    });

    // Typing re-validates only if the field was already showing an error
    el.addEventListener('input', () => {
      if (touched.has(el.name)) validateField(el.name);
    });
  });

  function validateField(name) {
    const values = readForm(form);
    const errors = validateFields(values, getRules(values));
    setFieldError(form, name, errors[name] || '');
  }

  /** Validate everything (call this on submit) */
  return function validateAll() {
    const values = readForm(form);
    const errors = validateFields(values, getRules(values));

    // mark everything as touched, so future edits give live feedback
    Object.keys(values).forEach(n => touched.add(n));

    if (hasErrors(errors)) {
      showErrors(form, errors);
      return { ok: false, values, errors };
    }

    clearErrors(form);
    return { ok: true, values, errors: {} };
  };
}

/** Track whether a form has unsaved changes */
export function trackDirty(form, onChange) {
  let initial = JSON.stringify(readForm(form));

  function check() {
    const isDirty = JSON.stringify(readForm(form)) !== initial;
    onChange(isDirty);
  }

  form.addEventListener('input', check);
  form.addEventListener('change', check);

  return {
    reset() {
      initial = JSON.stringify(readForm(form));
      onChange(false);
    },
  };
}
