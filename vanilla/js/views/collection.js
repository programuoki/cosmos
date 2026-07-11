// "My Collection" — a sortable, searchable, paginated table.

import { getState, getFilteredFavorites, setPage, setSort } from '../state.js';
import { navigate } from '../router.js';
import { openModal } from '../components/modal.js';
import { openConfirm } from '../components/confirm.js';
import { formatDateHuman } from '../utils.js';

const tbody = document.getElementById('collection-body');
const emptyEl = document.getElementById('collection-empty');
const tableWrap = document.getElementById('collection-table-wrap');
const paginationEl = document.getElementById('pagination');

export function renderCollection() {
  const { favorites, collectionQuery, currentPage, pageSize } = getState();
  const rows = getFilteredFavorites();

  if (favorites.length === 0) {
    emptyEl.classList.remove('hidden');
    tableWrap.classList.add('hidden');
    paginationEl.innerHTML = '';
    return;
  }

  emptyEl.classList.add('hidden');
  tableWrap.classList.remove('hidden');

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(currentPage, totalPages);
  const start = (page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  tbody.innerHTML = '';

  if (pageRows.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 6;
    td.className = 'empty-state';
    td.textContent = `No entries match "${collectionQuery}".`;
    tr.appendChild(td);
    tbody.appendChild(tr);
    paginationEl.innerHTML = '';
    return;
  }

  const frag = document.createDocumentFragment();
  pageRows.forEach(fav => frag.appendChild(createRow(fav)));
  tbody.appendChild(frag);

  renderPagination(rows.length, totalPages, page);
  updateSortArrows();
}

function createRow(fav) {
  const tr = document.createElement('tr');

  // thumbnail
  const tdThumb = document.createElement('td');
  if (fav.media_type === 'image') {
    const img = document.createElement('img');
    img.src = fav.url;
    img.alt = '';
    img.className = 'thumb';
    img.loading = 'lazy';
    tdThumb.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'thumb-placeholder';
    ph.textContent = '📹';
    tdThumb.appendChild(ph);
  }
  tr.appendChild(tdThumb);

  // title → detail
  const tdTitle = document.createElement('td');
  tdTitle.className = 'row-title';
  tdTitle.textContent = fav.title;
  tdTitle.style.cursor = 'pointer';
  tdTitle.addEventListener('click', () => navigate(`/apod/${fav.date}`));
  tr.appendChild(tdTitle);

  // date
  const tdDate = document.createElement('td');
  tdDate.textContent = formatDateHuman(fav.date);
  tr.appendChild(tdDate);

  // rating
  const tdRating = document.createElement('td');
  if (fav.rating > 0) {
    tdRating.className = 'rating-display';
    tdRating.textContent = '★'.repeat(fav.rating) + '☆'.repeat(5 - fav.rating);
  } else {
    tdRating.className = 'rating-empty';
    tdRating.textContent = 'Not rated';
  }
  tr.appendChild(tdRating);

  // notes + tags
  const tdNotes = document.createElement('td');
  tdNotes.className = 'row-notes';
  if (fav.notes) {
    tdNotes.textContent = fav.notes;
    tdNotes.title = fav.notes;
  } else {
    const dash = document.createElement('span');
    dash.className = 'muted';
    dash.textContent = '—';
    tdNotes.appendChild(dash);
  }
  if (fav.tags && fav.tags.length > 0) {
    const wrap = document.createElement('div');
    fav.tags.forEach(t => {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = t;
      wrap.appendChild(tag);
    });
    tdNotes.appendChild(wrap);
  }
  tr.appendChild(tdNotes);

  // actions
  const tdActions = document.createElement('td');
  const actions = document.createElement('div');
  actions.className = 'row-actions';

  const editBtn = document.createElement('button');
  editBtn.className = 'btn btn-ghost btn-sm';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openModal(fav.date));
  actions.appendChild(editBtn);

  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger btn-sm';
  delBtn.textContent = 'Remove';
  delBtn.addEventListener('click', () => openConfirm(fav.date));
  actions.appendChild(delBtn);

  tdActions.appendChild(actions);
  tr.appendChild(tdActions);

  return tr;
}

function renderPagination(totalRows, totalPages, page) {
  paginationEl.innerHTML = '';

  const info = document.createElement('span');
  info.className = 'page-info';
  info.textContent = `${totalRows} ${totalRows === 1 ? 'entry' : 'entries'}`;

  if (totalPages <= 1) {
    paginationEl.appendChild(info);
    return;
  }

  const prev = document.createElement('button');
  prev.className = 'page-btn';
  prev.textContent = '‹';
  prev.disabled = page === 1;
  prev.addEventListener('click', () => setPage(page - 1));
  paginationEl.appendChild(prev);

  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.className = 'page-btn' + (p === page ? ' active' : '');
    btn.textContent = String(p);
    btn.addEventListener('click', () => setPage(p));
    paginationEl.appendChild(btn);
  }

  const next = document.createElement('button');
  next.className = 'page-btn';
  next.textContent = '›';
  next.disabled = page === totalPages;
  next.addEventListener('click', () => setPage(page + 1));
  paginationEl.appendChild(next);

  paginationEl.appendChild(info);
}

function updateSortArrows() {
  const { sortKey, sortDir } = getState();
  document.querySelectorAll('.sort-btn').forEach(btn => {
    const arrow = btn.querySelector('.arrow');
    arrow.textContent = btn.dataset.sort === sortKey
      ? (sortDir === 'asc' ? '▲' : '▼')
      : '';
  });
}

export function initCollection() {
  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.addEventListener('click', () => setSort(btn.dataset.sort));
  });
}
