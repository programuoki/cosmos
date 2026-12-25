// "My Collection" — a sortable, searchable, paginated table.
// It reads getState() and calls state actions (setSort/setPage), which notify()
// → this view re-renders itself. No manual wiring (thanks to lesson 16).

import {
  getState, getFilteredFavorites, setPage, setSort,
} from '../state.js';
import { openModal } from '../components/modal.js';
import { openConfirm } from '../components/confirm.js';
import { formatDateHuman } from '../utils.js';

const tbody = document.getElementById('collection-body');
const paginationEl = document.getElementById('pagination');

export function renderCollection() {
  const { favorites, collectionQuery, currentPage, pageSize } = getState();
  const rows = getFilteredFavorites();                  // searched + sorted (state.js)

  // --- pagination maths ---
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(currentPage, totalPages);       // clamp: page may be stale
  const start = (page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);  // just this page's slice

  tbody.innerHTML = '';
  if (rows.length === 0) {
    tbody.appendChild(createMessageRow(favorites.length === 0
      ? 'Your collection is empty. Click ♡ on a picture to save it here.'
      : `No entries match "${collectionQuery}".`));
  }
  const frag = document.createDocumentFragment();
  pageRows.forEach(fav => frag.appendChild(createRow(fav)));
  tbody.appendChild(frag);

  renderPagination(totalPages, page);
  updateSortArrows();
}

function createRow(fav) {
  const tr = document.createElement('tr');

  const title = document.createElement('td');
  title.textContent = fav.title;

  const date = document.createElement('td');
  date.textContent = formatDateHuman(fav.date);

  const rating = document.createElement('td');
  rating.textContent = fav.rating > 0
    ? '★'.repeat(fav.rating) + '☆'.repeat(5 - fav.rating)
    : 'Not rated';

  const notes = document.createElement('td');
  notes.className = 'row-notes';
  notes.textContent = [fav.notes, ...fav.tags.map(t => `#${t}`)].filter(Boolean).join(' ');

  const actions = document.createElement('td');
  const editBtn = document.createElement('button');
  editBtn.className = 'btn btn-ghost btn-sm';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openModal(fav.date));
  actions.append(editBtn, ' ');

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn btn-danger btn-sm';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', () => openConfirm(fav.date));
  actions.appendChild(removeBtn);

  tr.append(title, date, rating, notes, actions);
  return tr;
}

/** One wide cell instead of rows: "empty" or "nothing found" */
function createMessageRow(message) {
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = 5;
  td.className = 'muted';
  td.textContent = message;
  tr.appendChild(td);
  return tr;
}

function renderPagination(totalPages, page) {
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
  const { sortKey, sortDir } = getState();
  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.querySelector('.arrow').textContent =
      btn.dataset.sort === sortKey ? (sortDir === 'asc' ? '▲' : '▼') : '';
  });
}

export function initCollection() {
  // One listener per sortable header → setSort(column)
  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.addEventListener('click', () => setSort(btn.dataset.sort));
  });
}
