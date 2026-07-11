import type { SavedPicture, SortKey } from '../types.js';
import { getState, getFilteredSaved, setPage, setSort } from '../state.js';
import { navigate } from '../lib/router.js';
import { openModal } from '../components/modal.js';
import { openConfirm } from '../components/confirm.js';
import { byId, queryAll, clear, el } from '../lib/dom.js';
import { formatDate } from '../lib/utils.js';

function isSortKey(value: string): value is SortKey {
  return value === 'title' || value === 'date' || value === 'rating';
}

export function renderCollection(): void {
  const { saved, collectionQuery, currentPage, pageSize } = getState();
  const rows = getFilteredSaved();

  const empty = byId('collection-empty');
  const tableWrap = byId('collection-table-wrap');
  const tbody = byId('collection-body');
  const pagination = byId('pagination');

  if (saved.length === 0) {
    empty.classList.remove('hidden');
    tableWrap.classList.add('hidden');
    clear(pagination);
    return;
  }

  empty.classList.add('hidden');
  tableWrap.classList.remove('hidden');

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(currentPage, totalPages);
  const start = (page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  clear(tbody);

  if (pageRows.length === 0) {
    const cell = el('td', {
      class: 'empty-state',
      colSpan: 6,
      textContent: `No entries match "${collectionQuery}".`,
    });
    tbody.append(el('tr', {}, [cell]));
    clear(pagination);
    return;
  }

  const fragment = document.createDocumentFragment();
  pageRows.forEach((row) => fragment.append(createRow(row)));
  tbody.append(fragment);

  renderPagination(rows.length, totalPages, page);
  updateSortArrows();
}

function createRow(saved: SavedPicture): HTMLTableRowElement {
  const { picture, rating, notes, tags } = saved;

  const thumb = el('td', {}, [
    picture.media_type === 'image'
      ? el('img', { src: picture.url, alt: '', class: 'thumb', loading: 'lazy' })
      : el('div', { class: 'thumb-placeholder', textContent: '📹' }),
  ]);

  const title = el('td', { class: 'row-title', textContent: picture.title });
  title.style.cursor = 'pointer';
  title.addEventListener('click', () => navigate(`/apod/${picture.date}`));

  const date = el('td', { textContent: formatDate(picture.date) });

  const ratingCell =
    rating > 0
      ? el('td', {
          class: 'rating-display',
          textContent: '★'.repeat(rating) + '☆'.repeat(5 - rating),
        })
      : el('td', { class: 'rating-empty', textContent: 'Not rated' });

  const notesCell = el('td', { class: 'row-notes' });
  if (notes) {
    notesCell.textContent = notes;
    notesCell.title = notes;
  } else {
    notesCell.append(el('span', { class: 'muted', textContent: '—' }));
  }
  if (tags.length > 0) {
    notesCell.append(
      el('div', {}, tags.map((tag) => el('span', { class: 'tag', textContent: tag }))),
    );
  }

  const editButton = el('button', { class: 'btn btn-ghost btn-sm', textContent: 'Edit' });
  editButton.addEventListener('click', () => openModal(picture.date));

  const removeButton = el('button', { class: 'btn btn-danger btn-sm', textContent: 'Remove' });
  removeButton.addEventListener('click', () => openConfirm(picture.date));

  const actions = el('td', {}, [
    el('div', { class: 'row-actions' }, [editButton, removeButton]),
  ]);

  return el('tr', {}, [thumb, title, date, ratingCell, notesCell, actions]);
}

function renderPagination(total: number, totalPages: number, page: number): void {
  const pagination = byId('pagination');
  clear(pagination);

  const info = el('span', {
    class: 'page-info',
    textContent: `${total} ${total === 1 ? 'entry' : 'entries'}`,
  });

  if (totalPages <= 1) {
    pagination.append(info);
    return;
  }

  const prev = el('button', { class: 'page-btn', textContent: '‹', disabled: page === 1 });
  prev.addEventListener('click', () => setPage(page - 1));
  pagination.append(prev);

  for (let p = 1; p <= totalPages; p++) {
    const button = el('button', {
      class: `page-btn${p === page ? ' active' : ''}`,
      textContent: String(p),
    });
    button.addEventListener('click', () => setPage(p));
    pagination.append(button);
  }

  const next = el('button', {
    class: 'page-btn',
    textContent: '›',
    disabled: page === totalPages,
  });
  next.addEventListener('click', () => setPage(page + 1));
  pagination.append(next, info);
}

function updateSortArrows(): void {
  const { sortKey, sortDirection } = getState();

  queryAll('.sort-btn').forEach((button) => {
    const arrow = button.querySelector('.arrow');
    if (!arrow) return;

    arrow.textContent =
      button.dataset['sort'] === sortKey ? (sortDirection === 'asc' ? '▲' : '▼') : '';
  });
}

export function initCollection(): void {
  queryAll('.sort-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset['sort'];
      if (key !== undefined && isSortKey(key)) setSort(key);
    });
  });
}
