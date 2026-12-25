// A toast: a short message in the corner that goes away by itself.

const toastsEl = document.getElementById('toasts');

export function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastsEl.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('leaving');              // the CSS slides it out...
    setTimeout(() => toast.remove(), 200);       // ...then it is really removed
  }, 2600);
}
