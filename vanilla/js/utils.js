// Small pure helpers. Easy to test — no DOM, no state.

/** Date → "YYYY-MM-DD" (the format the NASA API expects) */
export function formatDateParam(date) {
  return date.toISOString().split('T')[0];
}

/** "2026-07-11" → "7/11/2026" (or "July 11, 2026" when long) */
export function formatDateHuman(dateStr, long = false) {
  const options = long
    ? { year: 'numeric', month: 'long', day: 'numeric' }
    : undefined;
  return new Date(dateStr).toLocaleDateString(undefined, options);
}

/** Cut a long string and add an ellipsis */
export function truncate(str, max) {
  return str.length > max ? str.slice(0, max) + '…' : str;
}

/** "nebula, moon,  " → ["nebula", "moon"] */
export function parseTags(raw) {
  return raw.split(',').map(t => t.trim()).filter(Boolean);
}

/** Wait for the user to stop typing before running fn */
export function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/** Replace an element's contents with a status message */
export function showStatus(el, message) {
  el.innerHTML = '';
  const p = document.createElement('p');
  p.className = 'status';
  p.textContent = message;
  el.appendChild(p);
}
