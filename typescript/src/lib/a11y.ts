/**
 * Accessibility helpers.
 *
 * Focus trapping is not polish — it's WCAG 2.4.3. Without it, a keyboard
 * user can Tab out of an open modal into the page behind it and be lost.
 */

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusable(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.offsetParent !== null,
  );
}

export function trapFocus(
  container: HTMLElement,
  options: { initialFocus?: HTMLElement } = {},
): () => void {
  const previous = document.activeElement;

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;

    const focusable = getFocusable(container);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (first === undefined || last === undefined) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  container.addEventListener('keydown', onKeydown);
  (options.initialFocus ?? getFocusable(container)[0])?.focus();

  return function release(): void {
    container.removeEventListener('keydown', onKeydown);
    if (previous instanceof HTMLElement) previous.focus();
  };
}

/** Hide the rest of the page from screen readers while a dialog is open. */
export function hideBackground(dialog: HTMLElement): () => void {
  const siblings = [...document.body.children].filter((el) => el !== dialog);
  siblings.forEach((el) => el.setAttribute('aria-hidden', 'true'));

  return function restore(): void {
    siblings.forEach((el) => el.removeAttribute('aria-hidden'));
  };
}

let liveRegion: HTMLElement | undefined;

/** Announce something to screen readers without moving focus. */
export function announce(message: string): void {
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.className = 'sr-only';
    document.body.append(liveRegion);
  }

  liveRegion.textContent = '';
  setTimeout(() => {
    if (liveRegion) liveRegion.textContent = message;
  }, 50);
}

/** Arrow-key navigation for a group of buttons acting as a radio group. */
export function makeRadioGroup(
  container: HTMLElement,
  onSelect: (value: number) => void,
): void {
  const options = [...container.querySelectorAll<HTMLElement>('[data-value]')];

  options.forEach((option, index) => {
    option.setAttribute('role', 'radio');
    option.tabIndex = index === 0 ? 0 : -1;

    option.addEventListener('keydown', (event) => {
      let next: HTMLElement | undefined;

      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
        next = options[(index + 1) % options.length];
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
        next = options[(index - 1 + options.length) % options.length];
      } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        onSelect(Number(option.dataset['value']));
        return;
      } else {
        return;
      }

      if (!next) return;

      event.preventDefault();
      options.forEach((o) => (o.tabIndex = -1));
      next.tabIndex = 0;
      next.focus();
      onSelect(Number(next.dataset['value']));
    });
  });
}
