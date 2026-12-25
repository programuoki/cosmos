// Small pure helpers. No DOM state of their own, easy to reason about.
// We'll add more to this file as the app grows.

/** "2026-07-11" → "7/11/2026" (or "July 11, 2026" when long) */
export function formatDateHuman(dateStr, long = false) {
  const options = long
    ? { year: 'numeric', month: 'long', day: 'numeric' }
    : undefined;
  return new Date(dateStr).toLocaleDateString(undefined, options);
}

/**
 * HTML from an API → plain text: "<b>Moon</b> &amp; Mars" → "Moon & Mars".
 * DOMParser reads the HTML in a separate, inactive document: no script runs and
 * no picture loads there. We take only its text.
 */
export function toText(html) {
  const page = new DOMParser().parseFromString(html ?? '', 'text/html');
  return page.body.textContent.trim();
}

/** Cut a long string and add an ellipsis */
export function truncate(str, max) {
  return str.length > max ? str.slice(0, max) + '…' : str;
}

/**
 * Wait for the user to stop calling this for `delay` ms before running fn.
 * Each call cancels the previous pending run (clearTimeout) and schedules a
 * new one (setTimeout). Only the LAST call in a burst actually fires.
 */
export function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/** Replace an element's contents with a single status message. */
export function showStatus(el, message) {
  el.innerHTML = '';                       // clearing is safe (no user data here)
  const p = document.createElement('p');
  p.className = 'status';
  p.textContent = message;                 // the MESSAGE goes in as text, not HTML
  el.appendChild(p);
}
