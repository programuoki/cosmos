// Validation rules — pure functions, no DOM, no state.
// This is the part you can unit-test without a browser.

/** Every rule takes a value and returns an error string, or null if valid. */

export const required = (label = 'This field') => (value) =>
  !value || String(value).trim() === '' ? `${label} is required.` : null;

export const minLength = (n, label = 'This field') => (value) =>
  value && value.length < n ? `${label} must be at least ${n} characters.` : null;

export const maxLength = (n, label = 'This field') => (value) =>
  value && value.length > n ? `${label} must be ${n} characters or fewer.` : null;

export const email = () => (value) => {
  if (!value) return null;
  // Good enough for a UI. Real validation = send a confirmation email.
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return pattern.test(value) ? null : 'Please enter a valid email address.';
};

export const url = () => (value) => {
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

export const matches = (otherValue, message) => (value) =>
  value !== otherValue ? message : null;

export const checked = (message) => (value) =>
  value === true ? null : message;

export const range = (min, max, label = 'Value') => (value) => {
  const n = Number(value);
  if (Number.isNaN(n)) return `${label} must be a number.`;
  if (n < min || n > max) return `${label} must be between ${min} and ${max}.`;
  return null;
};

/** Password strength — returns { score 0-4, label, errors[] } */
export function checkPassword(password) {
  const errors = [];
  let score = 0;

  if (!password) {
    return { score: 0, label: '', errors: ['Password is required.'] };
  }

  if (password.length < 8) {
    errors.push('At least 8 characters.');
  } else {
    score++;
  }

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    errors.push('Mix of upper and lower case letters.');
  } else {
    score++;
  }

  if (!/\d/.test(password)) {
    errors.push('At least one number.');
  } else {
    score++;
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push('At least one symbol (!, ?, #…).');
  } else {
    score++;
  }

  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];

  return { score, label: labels[score], errors };
}

/**
 * Run a set of rules over a set of values.
 *
 *   const errors = validateFields(
 *     { email: 'nope', name: '' },
 *     { email: [required('Email'), email()], name: [required('Name')] }
 *   );
 *   // → { email: 'Please enter a valid email address.', name: 'Name is required.' }
 *
 * Returns an object of fieldName → first error message.
 */
export function validateFields(values, rules) {
  const errors = {};

  for (const [field, fieldRules] of Object.entries(rules)) {
    for (const rule of fieldRules) {
      const error = rule(values[field]);
      if (error) {
        errors[field] = error;      // keep only the FIRST error per field
        break;
      }
    }
  }

  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
