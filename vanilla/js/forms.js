// Shared form helpers — used by settings, contact and register.
// The heart of this file is attachLiveValidation, which encodes the UX
// progression: validate on submit → on blur → on keystroke-once-in-error.

import { validateFields, hasErrors } from './validation.js';

/** Show/clear the error under a field, and mark the input invalid */
export function setFieldError(form, field, message) {
  const input = form.querySelector(`[name="${field}"]`);
  const errorEl = form.querySelector(`[data-error-for="${field}"]`);
  if (errorEl) errorEl.textContent = message || '';
  if (input) {
    input.classList.toggle('invalid', Boolean(message));
    input.setAttribute('aria-invalid', message ? 'true' : 'false');   // a11y
  }
}

/** Read a form's values into an object (checkboxes → booleans) */
export function readForm(form) {
  const values = {};
  form.querySelectorAll('input, textarea, select').forEach(el => {
    if (!el.name) return;
    values[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  });
  return values;
}

/** The other direction: put an object's values into a form */
export function fillForm(form, values) {
  for (const [name, value] of Object.entries(values)) {
    const el = form.querySelector(`[name="${name}"]`);
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = Boolean(value);
    else el.value = value ?? '';
  }
}

/**
 * Attach LIVE validation — the progression we teach:
 *   1. on SUBMIT   — validateAll() (returned below). Simple, but late.
 *   2. on BLUR     — validate a field as soon as they leave it.
 *   3. on INPUT    — re-validate ONLY if the field already showed an error,
 *                    so it clears the moment they fix it.
 * Validating on keystroke from the START is hostile ("Email is invalid" after
 * one letter). After you've already complained, it's helpful. That's the judgment.
 */
export function attachLiveValidation(form, getRules) {
  const touched = new Set();

  form.querySelectorAll('input, textarea, select').forEach(el => {
    if (!el.name) return;

    el.addEventListener('blur', () => {          // (2) leaving marks it touched
      touched.add(el.name);
      validateField(el.name);
    });

    el.addEventListener('input', () => {          // (3) re-check only if already in error
      if (touched.has(el.name)) validateField(el.name);
    });
  });

  function validateField(name) {
    const errors = validateFields(readForm(form), getRules(readForm(form)));
    setFieldError(form, name, errors[name] || '');
  }

  return function validateAll() {                 // (1) call this on submit
    const values = readForm(form);
    const errors = validateFields(values, getRules(values));
    Object.keys(values).forEach(n => touched.add(n));   // now every field is live
    if (hasErrors(errors)) {
      Object.entries(errors).forEach(([f, m]) => setFieldError(form, f, m));
      return { ok: false, values, errors };
    }
    return { ok: true, values, errors: {} };
  };
}
