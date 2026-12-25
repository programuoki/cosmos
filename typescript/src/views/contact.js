// Contact form.
// HONEST NOTE: there is no backend. We SIMULATE the request — the validation,
// the loading state, the success and error handling are exactly what you'd write
// for a real endpoint. Only fakeSend() would change.

import { attachLiveValidation, readForm, setFieldError } from '../forms.js';
import { required, email, minLength, maxLength, validateFields } from '../validation.js';
import { showToast } from '../toast.js';

const form = document.getElementById('contact-form');
const submitBtn = document.getElementById('contact-submit');
const subjectSelect = form.querySelector('[name="subject"]');
const messageInput = form.querySelector('[name="message"]');
const messageHint = document.getElementById('message-hint');

// CROSS-FIELD: rules() receives the current values, so one field can change
// another's rules. Picking "Bug report" raises the message minimum 20 → 50.
function rules(values) {
  const base = {
    name: [required('Name'), maxLength(60, 'Name')],
    email: [required('Email'), email()],
    subject: [required('Subject')],
    message: [required('Message'), minLength(20, 'Message'), maxLength(1000, 'Message')],
  };
  if (values.subject === 'bug') {
    base.message = [required('Message'), minLength(50, 'A bug report'), maxLength(1000, 'Message')];
  }
  return base;
}

export function initContact() {
  const validateAll = attachLiveValidation(form, rules);

  // A new subject brings a new message rule: say so, and re-check a message
  // that is already marked as wrong.
  subjectSelect.addEventListener('change', () => {
    messageHint.textContent = subjectSelect.value === 'bug'
      ? 'For a bug report: at least 50 characters. What did you do, what happened?'
      : 'At least 20 characters.';
    if (messageInput.classList.contains('invalid')) {
      const values = readForm(form);
      setFieldError(form, 'message', validateFields(values, rules(values)).message);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const result = validateAll();
    if (!result.ok) { showToast('Please fix the errors below', 'error'); return; }

    // --- submit lifecycle: disable → "Sending…" → success / error → restore ---
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    try {
      await fakeSend(result.values);
      form.classList.add('hidden');                 // show the success panel
      document.getElementById('contact-success').classList.remove('hidden');
      showToast('Message sent');
    } catch (error) {
      showToast(error.message, 'error');            // an error toast, form stays
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send message';
    }
  });
}

/**
 * Pretend to POST the form. A real one would be:
 *   const res = await fetch('/api/contact', { method: 'POST', body: JSON.stringify(values) });
 *   if (!res.ok) throw new Error('Could not send your message.');
 * Everything around it is identical — only THIS function changes.
 */
function fakeSend(values) {
  return new Promise((resolve, reject) => setTimeout(() => {
    if (values.email.endsWith('@example.com')) reject(new Error('That email domain is not accepted.'));
    else resolve({ ok: true });
  }, 900));
}
