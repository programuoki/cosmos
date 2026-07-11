/**
 * Validation rules — pure functions, fully typed.
 *
 * `Rule<T>` = (value: T) => string | null
 * Return a message when invalid, null when valid.
 */

import type { Rule, ValidationErrors } from '../types.js';

export const required =
  (label = 'This field'): Rule<unknown> =>
  (value) =>
    value === undefined || value === null || String(value).trim() === ''
      ? `${label} is required.`
      : null;

export const minLength =
  (n: number, label = 'This field'): Rule<string> =>
  (value) =>
    value && value.length < n ? `${label} must be at least ${n} characters.` : null;

export const maxLength =
  (n: number, label = 'This field'): Rule<string> =>
  (value) =>
    value && value.length > n ? `${label} must be ${n} characters or fewer.` : null;

export const email =
  (): Rule<string> =>
  (value) => {
    if (!value) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
      ? null
      : 'Please enter a valid email address.';
  };

export const url =
  (): Rule<string> =>
  (value) => {
    if (!value) return null;
    try {
      const parsed = new URL(value);
      return ['http:', 'https:'].includes(parsed.protocol)
        ? null
        : 'URL must start with http:// or https://';
    } catch {
      return 'Please enter a valid URL.';
    }
  };

export const matches =
  (other: string, message: string): Rule<string> =>
  (value) =>
    value === other ? null : message;

export const isChecked =
  (message: string): Rule<boolean> =>
  (value) =>
    value ? null : message;

export const pattern =
  (regex: RegExp, message: string): Rule<string> =>
  (value) =>
    !value || regex.test(value) ? null : message;

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  errors: string[];
}

const PASSWORD_REQUIREMENTS = [
  'At least 8 characters.',
  'Mix of upper and lower case letters.',
  'At least one number.',
  'At least one symbol (!, ?, #…).',
] as const;

export function checkPassword(password: string): PasswordStrength {
  if (!password) {
    return { score: 0, label: '', errors: [...PASSWORD_REQUIREMENTS] };
  }

  const errors: string[] = [];
  let score = 0;

  if (password.length < 8) errors.push(PASSWORD_REQUIREMENTS[0]);
  else score++;

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) errors.push(PASSWORD_REQUIREMENTS[1]);
  else score++;

  if (!/\d/.test(password)) errors.push(PASSWORD_REQUIREMENTS[2]);
  else score++;

  if (!/[^A-Za-z0-9]/.test(password)) errors.push(PASSWORD_REQUIREMENTS[3]);
  else score++;

  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'] as const;
  const clamped = Math.min(score, 4) as 0 | 1 | 2 | 3 | 4;

  return { score: clamped, label: labels[clamped], errors };
}

export function getPasswordRequirements(): readonly string[] {
  return PASSWORD_REQUIREMENTS;
}

/**
 * Run rules over values.
 *
 * The generic ties the rules to the shape of the values: you cannot write
 * a rule for a field that doesn't exist on T. Typo a field name and it's
 * a compile error, not a rule that silently never runs.
 */
export function validateFields<T extends Record<string, unknown>>(
  values: T,
  rules: Partial<Record<keyof T, Rule<never>[]>>,
): ValidationErrors<T> {
  const errors: ValidationErrors<T> = {};

  for (const key of Object.keys(rules) as (keyof T)[]) {
    const fieldRules = rules[key];
    if (!fieldRules) continue;

    for (const rule of fieldRules) {
      const error = (rule as Rule<unknown>)(values[key]);
      if (error !== null) {
        errors[key] = error;
        break; // first error per field only
      }
    }
  }

  return errors;
}

export function hasErrors<T>(errors: ValidationErrors<T>): boolean {
  return Object.keys(errors).length > 0;
}
