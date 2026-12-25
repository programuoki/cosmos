// "Remove from collection?" — a second dialog with the same accessibility work.

import { trapFocus, hideBackground } from '../a11y.js';
import { findFavorite, removeFavorite } from '../state.js';
import { showToast } from '../toast.js';
import { truncate } from '../utils.js';

const overlay = document.getElementById('confirm-overlay');
const text = document.getElementById('confirm-text');
const cancelBtn = document.getElementById('confirm-cancel');

let pending = null;             // the entry we are asking about
let releaseFocus = null;
let restoreBackground = null;

export function openConfirm(date) {
  pending = findFavorite(date);
  if (!pending) return;

  text.textContent = `"${pending.title}" will be removed from your collection.`;
  overlay.classList.remove('hidden');
  restoreBackground = hideBackground(overlay);
  releaseFocus = trapFocus(overlay, { initialFocus: cancelBtn });   // the safe button
}

export function closeConfirm() {
  overlay.classList.add('hidden');
  restoreBackground?.();
  releaseFocus?.();
  restoreBackground = null;
  releaseFocus = null;
}

export function initConfirm() {
  document.getElementById('confirm-ok').addEventListener('click', () => {
    closeConfirm();
    removeFavorite(pending.date);
    showToast(`Removed "${truncate(pending.title, 30)}"`);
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
