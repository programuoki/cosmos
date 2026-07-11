// The "edit entry" modal: star rating, notes, tags — with validation.

import { findFavorite, updateFavorite } from '../state.js';
import { showToast } from '../toast.js';
import { parseTags } from '../utils.js';
import { trapFocus, hideBackground, makeRadioGroup } from '../a11y.js';

const overlay = document.getElementById('modal-overlay');
const subtitle = document.getElementById('modal-subtitle');
const form = document.getElementById('edit-form');
const starsEl = document.getElementById('stars');
const notesInput = document.getElementById('notes');
const notesCount = document.getElementById('notes-count');
const tagsInput = document.getElementById('tags');
const ratingError = document.getElementById('rating-error');
const notesError = document.getElementById('notes-error');
const tagsError = document.getElementById('tags-error');
const cancelBtn = document.getElementById('modal-cancel');

let editingDate = null;
let draftRating = 0;
let releaseFocus = null;      // returned by trapFocus()
let restoreBackground = null; // returned by hideBackground()

export function openModal(date) {
  const fav = findFavorite(date);
  if (!fav) return;

  editingDate = date;
  draftRating = fav.rating || 0;

  subtitle.textContent = fav.title;
  notesInput.value = fav.notes || '';
  tagsInput.value = (fav.tags || []).join(', ');
  notesCount.textContent = String(notesInput.value.length);

  clearErrors();
  renderStars();

  overlay.classList.remove('hidden');

  // Accessibility: trap focus inside the dialog, hide the page behind it
  // from screen readers, and remember what to focus when we close.
  restoreBackground = hideBackground(overlay);
  releaseFocus = trapFocus(overlay, { initialFocus: notesInput });
}

export function closeModal() {
  overlay.classList.add('hidden');
  editingDate = null;
  draftRating = 0;
  clearErrors();

  restoreBackground?.();
  releaseFocus?.();      // also restores focus to the button that opened us
  restoreBackground = null;
  releaseFocus = null;
}

function renderStars() {
  starsEl.querySelectorAll('.star').forEach(star => {
    const value = Number(star.dataset.value);
    star.classList.toggle('filled', value <= draftRating);
    star.setAttribute('aria-checked', String(value === draftRating));
  });
}

function clearErrors() {
  ratingError.textContent = '';
  notesError.textContent = '';
  tagsError.textContent = '';
}

/** Validation — pure enough to unit test if we pass the values in */
export function validateEntry({ rating, notes, tags }) {
  const errors = {};

  if (rating < 1 || rating > 5) {
    errors.rating = 'Please choose a rating from 1 to 5 stars.';
  }
  if (notes.length > 280) {
    errors.notes = 'Notes must be 280 characters or fewer.';
  }
  if (tags.length > 5) {
    errors.tags = 'Please use at most 5 tags.';
  } else if (tags.some(t => t.length > 20)) {
    errors.tags = 'Each tag must be 20 characters or fewer.';
  }

  return errors;
}

export function initModal() {
  starsEl.querySelectorAll('.star').forEach(star => {
    star.addEventListener('click', () => {
      const value = Number(star.dataset.value);
      draftRating = (draftRating === value) ? 0 : value;   // same star again → clear
      renderStars();
    });
  });

  // Keyboard support for the star rating: arrow keys move, Space/Enter picks.
  // Without this the rating is mouse-only — a real accessibility failure.
  makeRadioGroup(starsEl, {
    onSelect: (value) => {
      draftRating = value;
      renderStars();
    },
  });

  notesInput.addEventListener('input', () => {
    notesCount.textContent = String(notesInput.value.length);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();                   // don't reload the page!

    const values = {
      rating: draftRating,
      notes: notesInput.value.trim(),
      tags: parseTags(tagsInput.value),
    };

    const errors = validateEntry(values);
    clearErrors();

    if (Object.keys(errors).length > 0) {
      if (errors.rating) ratingError.textContent = errors.rating;
      if (errors.notes) notesError.textContent = errors.notes;
      if (errors.tags) tagsError.textContent = errors.tags;
      showToast('Please fix the errors in the form', 'error');
      return;
    }

    updateFavorite(editingDate, values);   // state notifies → views re-render
    closeModal();
    showToast('Entry updated');
  });

  cancelBtn.addEventListener('click', closeModal);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();       // backdrop click
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.classList.contains('hidden')) {
      closeModal();
    }
  });
}
