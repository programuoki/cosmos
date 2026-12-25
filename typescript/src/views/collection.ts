// "My Collection" — a sortable, searchable, paginated table.
// It reads getState() and calls state actions (setSort/setPage), which notify()
// → this view re-renders itself. No manual wiring (thanks to lesson 16).

import type { SavedPicture, SortKey } from '../types.js';
import {
  getState, getFilteredSaved, setPage, setSort,
} from '../state.js';
import { openModal } from '../components/modal.js';
import { openConfirm } from '../components/confirm.js';
import { byId, formatDateHuman } from '../lib/utils.js';

const tbody = byId('collection-body');
const paginationEl = byId('pagination');

export function renderCollection(): void {
  const { saved, collectionQuery, currentPage, pageSize } = getState();
  const rows = getFilteredSaved();                  // searched + sorted (state.js)

  // --- pagination maths ---
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(currentPage, totalPages);       // clamp: page may be stale
  const start = (page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);  // just this page's slice

  tbody.innerHTML = '';
  if (rows.length === 0) {
    tbody.appendChild(createMessageRow(saved.length === 0
      ? 'Your collection is empty. Click ♡ on a picture to save it here.'
      : `No entries match "${collectionQuery}".`));
  }
  const frag = document.createDocumentFragment();
  pageRows.forEach(fav => frag.appendChild(createRow(fav)));
  tbody.appendChild(frag);

  renderPagination(totalPages, page);
  updateSortArrows();
}

function createRow({ picture, rating: stars, notes: text, tags }: SavedPicture): HTMLElement {
  const tr = document.createElement('tr');

  const title = document.createElement('td');
  title.textContent = picture.title;

  const date = document.createElement('td');
  date.textContent = formatDateHuman(picture.date);

  const rating = document.createElement('td');
  rating.textContent = stars > 0
    ? '★'.repeat(stars) + '☆'.repeat(5 - stars)
    : 'Not rated';

  const notes = document.createElement('td');
  notes.className = 'row-notes';
  notes.textContent = [text, ...tags.map(t => `#${t}`)].filter(Boolean).join(' ');

  const actions = document.createElement('td');
  const editBtn = document.createElement('button');
  editBtn.className = 'btn btn-ghost btn-sm';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openModal(picture.date));
  actions.append(editBtn, ' ');

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn btn-danger btn-sm';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', () => openConfirm(picture.date));
  actions.appendChild(removeBtn);

  tr.append(title, date, rating, notes, actions);
  return tr;
}

/** One wide cell instead of rows: "empty" or "nothing found" */
function createMessageRow(message: string): HTMLElement {
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = 5;
  td.className = 'muted';
  td.textContent = message;
  tr.appendChild(td);
  return tr;
}

function renderPagination(totalPages: number, page: number): void {
  paginationEl.innerHTML = '';
  if (totalPages <= 1) return;
  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.className = 'page-btn' + (p === page ? ' active' : '');
    btn.textContent = String(p);
    btn.addEventListener('click', () => setPage(p));    // setPage → notify → re-render
    paginationEl.appendChild(btn);
  }
}

function updateSortArrows() {
  const { sortKey, sortDirection } = getState();
  document.querySelectorAll<HTMLElement>('.sort-btn').forEach(btn => {
    const arrow = btn.querySelector('.arrow');
    if (arrow) arrow.textContent =
      btn.dataset.sort === sortKey ? (sortDirection === 'asc' ? '▲' : '▼') : '';
  });
}

export function initCollection(): void {
  // One listener per sortable header → setSort(column)
  document.querySelectorAll<HTMLElement>('.sort-btn').forEach(btn => {
    btn.addEventListener('click', () => setSort(btn.dataset.sort as SortKey));
  });
}
