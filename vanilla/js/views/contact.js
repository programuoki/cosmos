// Contact form.
//
// HONEST NOTE (and a real lesson): this app has no backend, so there is
// nothing to POST to. We SIMULATE the network request — the validation,
// the loading state, the success and error handling are all exactly what
// you'd write for a real endpoint. Only the `fetch` is faked.
//
// Validation style: ON SUBMIT first (see the comment at the bottom),
// then live once the user has been told about a problem.

import { attachLiveValidation } from '../forms.js';
import { required, email, minLength, maxLength } from '../validation.js';
import { showToast } from '../toast.js';

const form = document.getElementById('contact-form');
const submitBtn = document.getElementById('contact-submit');
const successEl = document.getElementById('contact-success');
const messageInput = form.querySelector('[name="message"]');
const messageCount = document.getElementById('message-count');
const subjectSelect = form.querySelector('[name="subject"]');

let validateAll;

// Rules can depend on OTHER field values — that's cross-field validation.
function rules(values) {
  const base = {
    name: [required('Name'), maxLength(60, 'Name')],
    email: [required('Email'), email()],
    subject: [required('Subject')],
    message: [required('Message'), minLength(20, 'Message'), maxLength(1000, 'Message')],
  };

  // If they picked "Bug report", demand more detail.
  if (values.subject === 'bug') {
    base.message = [
      required('Message'),
      minLength(50, 'A bug report'),
      maxLength(1000, 'Message'),
    ];
  }

  return base;
}

export function renderContact() {
  successEl.classList.add('hidden');
  form.classList.remove('hidden');
}

export function initContact() {
  validateAll = attachLiveValidation(form, rules);

  messageInput.addEventListener('input', () => {
    messageCount.textContent = String(messageInput.value.length);
  });

  // Changing the subject changes the rules → re-check the message field
  subjectSelect.addEventListener('change', () => {
    const hint = document.getElementById('message-hint');
    hint.textContent = subjectSelect.value === 'bug'
      ? 'For bug reports, please describe the steps to reproduce (50+ characters).'
      : 'Minimum 20 characters.';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const result = validateAll();
    if (!result.ok) {
      showToast('Please fix the errors below', 'error');
      return;
    }

    // --- submitting state ---
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    try {
      await fakeSend(result.values);

      form.classList.add('hidden');
      successEl.classList.remove('hidden');
      form.reset();
      messageCount.textContent = '0';
      showToast('Message sent');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send message';
    }
  });

  document.getElementById('contact-again').addEventListener('click', renderContact);
}

/**
 * Pretend to POST the form.
 *
 * A real implementation would be:
 *
 *   const response = await fetch('/api/contact', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify(values),
 *   });
 *   if (!response.ok) throw new Error('Could not send your message.');
 *
 * Everything around it — validation, the loading state, error handling —
 * is identical. Only this function changes.
 */
function fakeSend(values) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      // simulate a server rejecting a known-bad address
      if (values.email.endsWith('@example.com')) {
        reject(new Error('That email domain is not accepted.'));
      } else {
        resolve({ ok: true });
      }
    }, 900);
  });
}
