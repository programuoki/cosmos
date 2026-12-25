// "Remove from collection?" — a second dialog with the same accessibility work.

import { trapFocus, hideBackground } from '../a11y.js';
import type { SavedPicture } from '../types.js';
import { findSaved, removeSaved } from '../state.js';
import { showToast } from '../toast.js';
import { byId, truncate } from '../lib/utils.js';

const overlay = byId('confirm-overlay');
const text = byId('confirm-text');
const cancelBtn = byId('confirm-cancel');

let pending: SavedPicture | undefined;             // the entry we are asking about
let releaseFocus: (() => void) | null = null;
let restoreBackground: (() => void) | null = null;

export function openConfirm(date: string): void {
  pending = findSaved(date);
  if (!pending) return;

  text.textContent = `"${pending.picture.title}" will be removed from your collection.`;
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
  byId('confirm-ok').addEventListener('click', () => {
    closeConfirm();
    if (!pending) return;
    removeSaved(pending.picture.date);
    showToast(`Removed "${truncate(pending.picture.title, 30)}"`);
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
