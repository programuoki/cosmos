import type { Rating } from '../types.js';
import { findSaved, updateSaved } from '../state.js';
import { showToast } from './toast.js';
import { byId } from '../lib/dom.js';
import { parseTags } from '../lib/utils.js';
import { trapFocus, hideBackground, makeRadioGroup } from '../lib/a11y.js';

let editingDate: string | null = null;
let draftRating: Rating = 0;
let releaseFocus: (() => void) | null = null;
let restoreBackground: (() => void) | null = null;

function isRating(value: number): value is Rating {
  return Number.isInteger(value) && value >= 0 && value <= 5;
}

export function openModal(date: string): void {
  const saved = findSaved(date);
  if (!saved) return;

  editingDate = date;
  draftRating = saved.rating;

  byId('modal-subtitle').textContent = saved.picture.title;

  const notes = byId<HTMLTextAreaElement>('notes');
  notes.value = saved.notes;
  byId('notes-count').textContent = String(notes.value.length);

  byId<HTMLInputElement>('tags').value = saved.tags.join(', ');

  clearErrors();
  renderStars();

  const overlay = byId('modal-overlay');
  overlay.classList.remove('hidden');

  restoreBackground = hideBackground(overlay);
  releaseFocus = trapFocus(overlay, { initialFocus: notes });
}

export function closeModal(): void {
  byId('modal-overlay').classList.add('hidden');
  editingDate = null;
  draftRating = 0;
  clearErrors();

  restoreBackground?.();
  releaseFocus?.();
  restoreBackground = null;
  releaseFocus = null;
}

function renderStars(): void {
  byId('stars')
    .querySelectorAll<HTMLElement>('.star')
    .forEach((star) => {
      const value = Number(star.dataset['value']);
      star.classList.toggle('filled', value <= draftRating);
      star.setAttribute('aria-checked', String(value === draftRating));
    });
}

function clearErrors(): void {
  byId('rating-error').textContent = '';
  byId('notes-error').textContent = '';
  byId('tags-error').textContent = '';
}

function setRating(value: number): void {
  if (!isRating(value)) return;
  draftRating = draftRating === value ? 0 : value;
  renderStars();
}

export function initModal(): void {
  const stars = byId('stars');

  stars.querySelectorAll<HTMLElement>('.star').forEach((star) => {
    star.addEventListener('click', () => setRating(Number(star.dataset['value'])));
  });

  // Arrow-key support — without this the rating is mouse-only.
  makeRadioGroup(stars, (value) => {
    if (isRating(value)) {
      draftRating = value;
      renderStars();
    }
  });

  const notes = byId<HTMLTextAreaElement>('notes');
  notes.addEventListener('input', () => {
    byId('notes-count').textContent = String(notes.value.length);
  });

  byId<HTMLFormElement>('edit-form').addEventListener('submit', (event) => {
    event.preventDefault();

    if (editingDate === null) return;

    const notesValue = notes.value.trim();
    const tags = parseTags(byId<HTMLInputElement>('tags').value);

    clearErrors();
    let valid = true;

    if (draftRating < 1) {
      byId('rating-error').textContent = 'Please choose a rating from 1 to 5 stars.';
      valid = false;
    }
    if (notesValue.length > 280) {
      byId('notes-error').textContent = 'Notes must be 280 characters or fewer.';
      valid = false;
    }
    if (tags.length > 5) {
      byId('tags-error').textContent = 'Please use at most 5 tags.';
      valid = false;
    } else if (tags.some((tag) => tag.length > 20)) {
      byId('tags-error').textContent = 'Each tag must be 20 characters or fewer.';
      valid = false;
    }

    if (!valid) {
      showToast('Please fix the errors in the form', 'error');
      return;
    }

    updateSaved(editingDate, { rating: draftRating, notes: notesValue, tags });
    closeModal();
    showToast('Entry updated');
  });

  byId('modal-cancel').addEventListener('click', closeModal);

  const overlay = byId('modal-overlay');
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.classList.contains('hidden')) {
      closeModal();
    }
  });
}
