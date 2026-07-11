// "Remove from collection?" confirmation dialog.

import { findFavorite, removeFavorite } from '../state.js';
import { showToast } from '../toast.js';
import { truncate } from '../utils.js';
import { trapFocus, hideBackground } from '../a11y.js';

const overlay = document.getElementById('confirm-overlay');
const text = document.getElementById('confirm-text');
const cancelBtn = document.getElementById('confirm-cancel');
const okBtn = document.getElementById('confirm-ok');

let pendingDate = null;
let releaseFocus = null;
let restoreBackground = null;

export function openConfirm(date) {
  const fav = findFavorite(date);
  if (!fav) return;

  pendingDate = date;
  text.textContent = `"${fav.title}" will be removed from your collection.`;
  overlay.classList.remove('hidden');

  restoreBackground = hideBackground(overlay);
  releaseFocus = trapFocus(overlay, { initialFocus: okBtn });
}

export function closeConfirm() {
  overlay.classList.add('hidden');
  pendingDate = null;

  restoreBackground?.();
  releaseFocus?.();
  restoreBackground = null;
  releaseFocus = null;
}

export function initConfirm() {
  okBtn.addEventListener('click', () => {
    const fav = findFavorite(pendingDate);
    removeFavorite(pendingDate);          // state notifies → views re-render
    closeConfirm();
    if (fav) showToast(`Removed "${truncate(fav.title, 30)}"`);
  });

  cancelBtn.addEventListener('click', closeConfirm);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeConfirm();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.classList.contains('hidden')) {
      closeConfirm();
    }
  });
}
