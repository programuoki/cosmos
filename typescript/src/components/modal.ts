// The "edit entry" modal: star rating, notes and tags for one saved picture.
// The accessibility work is in openModal/closeModal: trap focus on open, restore
// it on close, hide the background, close on Esc or a backdrop click.

import { byId } from '../lib/utils.js';
import { trapFocus, hideBackground, makeRadioGroup } from '../a11y.js';
import type { Rating } from '../types.js';
import { findSaved, updateSaved } from '../state.js';
import { showToast } from '../toast.js';

const overlay = byId('modal-overlay');
const subtitle = byId('modal-subtitle');
const form = byId('edit-form');
const starsEl = byId('stars');
const notesInput = byId('notes') as HTMLTextAreaElement;
const tagsInput = byId('tags') as HTMLInputElement;

let editingDate = '';
let draftRating: Rating = 0;            // chosen in the dialog, saved only on "Save"
let releaseFocus: (() => void) | null = null;        // returned by trapFocus()
let restoreBackground: (() => void) | null = null;   // returned by hideBackground()

export function openModal(date: string): void {
  const fav = findSaved(date);
  if (!fav) return;

  editingDate = date;
  draftRating = fav.rating;
  subtitle.textContent = fav.picture.title;
  notesInput.value = fav.notes;
  tagsInput.value = fav.tags.join(', ');
  renderStars();

  overlay.classList.remove('hidden');

  // (1) hide the page behind from screen readers, (2) trap focus in the dialog,
  // and remember what to focus when we close.
  restoreBackground = hideBackground(overlay);
  releaseFocus = trapFocus(overlay, { initialFocus: notesInput });
}

export function closeModal(): void {
  overlay.classList.add('hidden');
  restoreBackground?.();
  releaseFocus?.();             // also restores focus to the button that opened us
  restoreBackground = null;
  releaseFocus = null;
}

function renderStars() {
  starsEl.querySelectorAll<HTMLElement>('.star').forEach(star => {
    const value = Number(star.dataset.value);
    star.classList.toggle('filled', value <= draftRating);
    star.setAttribute('aria-checked', String(value === draftRating));
  });
}

function chooseRating(value: number): void {
  draftRating = value as Rating;
  renderStars();
}

export function initModal() {
  starsEl.querySelectorAll<HTMLElement>('.star').forEach(star => {
    star.addEventListener('click', () => chooseRating(Number(star.dataset.value)));
  });
  makeRadioGroup(starsEl, { onSelect: chooseRating });      // the same with the keyboard

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    updateSaved(editingDate, {                           // notify() → the table redraws
      rating: draftRating,
      notes: notesInput.value.trim(),
      tags: tagsInput.value.split(',').map(t => t.trim()).filter(Boolean),
    });
    closeModal();
    showToast('Entry updated');
  });

  byId('modal-cancel').addEventListener('click', closeModal);

  // backdrop click closes (but a click INSIDE the modal must not)
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  // Escape always closes an open dialog
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.classList.contains('hidden')) {
      closeModal();
    }
  });
}
