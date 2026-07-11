/**
 * Form helpers: reading values, painting errors, live validation.
 */

import type { Rule, ValidationErrors } from '../types.js';
import { validateFields, hasErrors } from './validation.js';

export type FormValues = Record<string, string | boolean>;

export function readForm(form: HTMLFormElement): FormValues {
  const values: FormValues = {};

  for (const element of form.elements) {
    if (
      !(element instanceof HTMLInputElement) &&
      !(element instanceof HTMLTextAreaElement) &&
      !(element instanceof HTMLSelectElement)
    ) {
      continue;
    }
    if (!element.name) continue;

    values[element.name] =
      element instanceof HTMLInputElement && element.type === 'checkbox'
        ? element.checked
        : element.value;
  }

  return values;
}

export function fillForm(form: HTMLFormElement, values: object): void {
  for (const [name, value] of Object.entries(values)) {
    const field = form.elements.namedItem(name);

    if (field instanceof HTMLInputElement && field.type === 'checkbox') {
      field.checked = Boolean(value);
    } else if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLSelectElement
    ) {
      field.value = value === undefined || value === null ? '' : String(value);
    }
  }
}

export function setFieldError(form: HTMLFormElement, field: string, message: string): void {
  const errorEl = form.querySelector(`[data-error-for="${field}"]`);
  if (errorEl) errorEl.textContent = message;

  const input = form.elements.namedItem(field);
  if (input instanceof HTMLElement) {
    input.classList.toggle('invalid', message !== '');
    input.setAttribute('aria-invalid', message !== '' ? 'true' : 'false');
  }
}

export function clearErrors(form: HTMLFormElement): void {
  form.querySelectorAll('[data-error-for]').forEach((el) => (el.textContent = ''));
  form.querySelectorAll('.invalid').forEach((el) => {
    el.classList.remove('invalid');
    el.setAttribute('aria-invalid', 'false');
  });
}

export function showErrors<T>(form: HTMLFormElement, errors: ValidationErrors<T>): void {
  clearErrors(form);

  for (const [field, message] of Object.entries(errors)) {
    setFieldError(form, field, String(message));
  }

  const first = Object.keys(errors)[0];
  if (first !== undefined) {
    const input = form.elements.namedItem(first);
    if (input instanceof HTMLElement) input.focus();
  }
}

export type RulesFor = (values: FormValues) => Partial<Record<string, Rule<never>[]>>;

export interface ValidationResult {
  ok: boolean;
  values: FormValues;
}

/**
 * Live validation, done the way that doesn't annoy people:
 *
 *   1. On SUBMIT, validate everything.
 *   2. On BLUR, validate the field they just left.
 *   3. Once a field is SHOWING an error, re-validate on every keystroke,
 *      so the error clears the moment they fix it.
 *
 * Step 3 is the subtle one. Validating on every keystroke from the start
 * is hostile — "Email is invalid" after the first letter. Validating on
 * keystroke only AFTER you've already complained is helpful.
 */
export function attachLiveValidation(
  form: HTMLFormElement,
  getRules: RulesFor,
): () => ValidationResult {
  const touched = new Set<string>();

  function validateField(name: string): void {
    const values = readForm(form);
    const errors = validateFields(values, getRules(values));
    setFieldError(form, name, String(errors[name] ?? ''));
  }

  for (const element of form.elements) {
    if (!(element instanceof HTMLElement)) continue;

    const name = (element as HTMLInputElement).name;
    if (!name) continue;

    element.addEventListener('blur', () => {
      touched.add(name);
      validateField(name);
    });

    element.addEventListener('input', () => {
      if (touched.has(name)) validateField(name);
    });
  }

  return function validateAll(): ValidationResult {
    const values = readForm(form);
    const errors = validateFields(values, getRules(values));

    Object.keys(values).forEach((name) => touched.add(name));

    if (hasErrors(errors)) {
      showErrors(form, errors);
      return { ok: false, values };
    }

    clearErrors(form);
    return { ok: true, values };
  };
}

export function trackDirty(
  form: HTMLFormElement,
  onChange: (dirty: boolean) => void,
): { reset: () => void } {
  let initial = JSON.stringify(readForm(form));

  const check = (): void => {
    onChange(JSON.stringify(readForm(form)) !== initial);
  };

  form.addEventListener('input', check);
  form.addEventListener('change', check);

  return {
    reset(): void {
      initial = JSON.stringify(readForm(form));
      onChange(false);
    },
  };
}
