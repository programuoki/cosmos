import { byId, el } from '../lib/dom.js';

type ToastType = 'success' | 'error';

export function showToast(message: string, type: ToastType = 'success'): void {
  const container = byId('toasts');
  const toast = el('div', { class: `toast ${type}`, textContent: message });

  container.append(toast);

  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 200);
  }, 2600);
}
