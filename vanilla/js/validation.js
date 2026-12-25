// Validation rules — pure functions, no DOM, no state. This is the part you
// can unit-test without a browser. Rules COMPOSE: a field gets an array of them.
//
// Each rule takes a value and returns an error string, or null if valid.

export const required = (label = 'This field') => (value) =>
  !value || String(value).trim() === '' ? `${label} is required.` : null;

export const minLength = (n, label = 'This field') => (value) =>
  value && value.length < n ? `${label} must be at least ${n} characters.` : null;

export const maxLength = (n, label = 'This field') => (value) =>
  value && value.length > n ? `${label} must be ${n} characters or fewer.` : null;

export const email = () => (value) => {
  if (!value) return null;                 // optional: empty is fine (add required to force it)
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;   // good enough for a UI
  return pattern.test(value) ? null : 'Please enter a valid email address.';
};

export const url = () => (value) => {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol)
      ? null : 'URL must start with http:// or https://';
  } catch {
    return 'Please enter a valid URL.';
  }
};

/** Cross-field: the value must be the same as another field's value */
export const matches = (otherValue, message) => (value) =>
  value !== otherValue ? message : null;

/** A checkbox that must be ticked */
export const checked = (message) => (value) =>
  value === true ? null : message;

export const PASSWORD_RULES = [
  'At least 8 characters.',
  'Lower and upper case letters.',
  'At least one number.',
  'At least one symbol (!, ?, #…).',
];

/** Password strength → { score: 0–4, label, errors: the rules it breaks } */
export function checkPassword(password) {
  const passed = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const errors = PASSWORD_RULES.filter((rule, i) => !passed[i]);
  const score = 4 - errors.length;
  return { score, label: ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'][score], errors };
}

/**
 * Run a set of rules over a set of values.
 *   validateFields({ email: 'nope' }, { email: [required('Email'), email()] })
 *   // → { email: 'Please enter a valid email address.' }
 */
export function validateFields(values, rules) {
  const errors = {};
  for (const [field, fieldRules] of Object.entries(rules)) {
    for (const rule of fieldRules) {
      const error = rule(values[field]);
      if (error) { errors[field] = error; break; }    // keep only the FIRST error per field
    }
  }
  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
