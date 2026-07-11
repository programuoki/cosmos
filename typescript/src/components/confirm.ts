import { findSaved, removeSaved } from '../state.js';
import { showToast } from './toast.js';
import { byId } from '../lib/dom.js';
import { truncate } from '../lib/utils.js';
import { trapFocus, hideBackground } from '../lib/a11y.js';

let pendingDate: string | null = null;
let releaseFocus: (() => void) | null = null;
let restoreBackground: (() => void) | null = null;

export function openConfirm(date: string): void {
  const saved = findSaved(date);
  if (!saved) return;

  pendingDate = date;
  byId('confirm-text').textContent =
    `"${saved.picture.title}" will be removed from your collection.`;

  const overlay = byId('confirm-overlay');
  overlay.classList.remove('hidden');

  restoreBackground = hideBackground(overlay);
  releaseFocus = trapFocus(overlay, { initialFocus: byId('confirm-ok') });
}

export function closeConfirm(): void {
  byId('confirm-overlay').classList.add('hidden');
  pendingDate = null;

  restoreBackground?.();
  releaseFocus?.();
  restoreBackground = null;
  releaseFocus = null;
}

export function initConfirm(): void {
  byId('confirm-ok').addEventListener('click', () => {
    if (pendingDate === null) return;

    const saved = findSaved(pendingDate);
    removeSaved(pendingDate);
    closeConfirm();

    if (saved) showToast(`Removed "${truncate(saved.picture.title, 30)}"`);
  });

  byId('confirm-cancel').addEventListener('click', closeConfirm);

  const overlay = byId('confirm-overlay');
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeConfirm();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.classList.contains('hidden')) {
      closeConfirm();
    }
  });
}
