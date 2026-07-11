/**
 * Contact form.
 *
 * There is no backend, so the submit is SIMULATED. The validation, the
 * loading state and the error handling are exactly what you would write
 * for a real endpoint — only `fakeSend` would change.
 */

import { attachLiveValidation, type RulesFor, type ValidationResult, type FormValues } from '../lib/forms.js';
import { required, email, minLength, maxLength } from '../lib/validation.js';
import { showToast } from '../components/toast.js';
import { byId } from '../lib/dom.js';

let validateAll: (() => ValidationResult) | null = null;

/** CROSS-FIELD rules: a bug report demands a longer message. */
const rules: RulesFor = (values) => ({
  name: [required('Name'), maxLength(60, 'Name')],
  email: [required('Email'), email()],
  subject: [required('Subject')],
  message:
    values['subject'] === 'bug'
      ? [required('Message'), minLength(50, 'A bug report'), maxLength(1000, 'Message')]
      : [required('Message'), minLength(20, 'Message'), maxLength(1000, 'Message')],
});

export function renderContact(): void {
  byId('contact-success').classList.add('hidden');
  byId('contact-form').classList.remove('hidden');
}

export function initContact(): void {
  const form = byId<HTMLFormElement>('contact-form');
  validateAll = attachLiveValidation(form, rules);

  const message = byId<HTMLTextAreaElement>('contact-message');
  message.addEventListener('input', () => {
    byId('message-count').textContent = String(message.value.length);
  });

  const subject = byId<HTMLSelectElement>('contact-subject');
  subject.addEventListener('change', () => {
    byId('message-hint').textContent =
      subject.value === 'bug'
        ? 'For bug reports, describe the steps to reproduce (50+ characters).'
        : 'Minimum 20 characters.';
  });

  const submit = byId<HTMLButtonElement>('contact-submit');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const result = validateAll?.();
    if (!result?.ok) {
      showToast('Please fix the errors below', 'error');
      return;
    }

    void send(form, submit, result.values);
  });

  byId('contact-again').addEventListener('click', renderContact);
}

async function send(
  form: HTMLFormElement,
  submit: HTMLButtonElement,
  values: FormValues,
): Promise<void> {
  submit.disabled = true;
  submit.textContent = 'Sending…';

  try {
    await fakeSend(values);

    form.classList.add('hidden');
    byId('contact-success').classList.remove('hidden');
    form.reset();
    byId('message-count').textContent = '0';
    showToast('Message sent');
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Could not send', 'error');
  } finally {
    submit.disabled = false;
    submit.textContent = 'Send message';
  }
}

/**
 * The real version would be:
 *
 *   const response = await fetch('/api/contact', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify(values),
 *   });
 *   if (!response.ok) throw new Error('Could not send your message.');
 */
function fakeSend(values: FormValues): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (String(values['email']).endsWith('@example.com')) {
        reject(new Error('That email domain is not accepted.'));
      } else {
        resolve();
      }
    }, 900);
  });
}
