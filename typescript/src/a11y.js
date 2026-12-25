// Accessibility helpers.
//
// The bug these fix: right now you can open a modal, press Tab, and your focus
// escapes to the page BEHIND it. A screen-reader or keyboard user then has no
// idea where they are. Every real dialog must:
//   1. move focus INTO the dialog when it opens
//   2. TRAP focus inside it while it's open
//   3. RESTORE focus to whatever opened it when it closes
// This is not optional polish — it's WCAG 2.1 (2.4.3 Focus Order, 2.1.2 No
// Keyboard Trap). Enterprise apps get audited on it.

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])', 'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusable(container) {
  return [...container.querySelectorAll(FOCUSABLE)]
    .filter(el => el.offsetParent !== null);        // skip hidden elements
}

/** Trap focus in a container. Returns release(), which also RESTORES focus. */
export function trapFocus(container, { initialFocus } = {}) {
  const previouslyFocused = document.activeElement;  // remember who opened us

  function onKeydown(e) {
    if (e.key !== 'Tab') return;
    const focusable = getFocusable(container);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey && document.activeElement === first) {      // Shift+Tab on first
      e.preventDefault(); last.focus();                        // → wrap to last
    } else if (!e.shiftKey && document.activeElement === last) { // Tab on last
      e.preventDefault(); first.focus();                       // → wrap to first
    }
  }

  container.addEventListener('keydown', onKeydown);
  (initialFocus || getFocusable(container)[0])?.focus();       // (1) move focus IN

  return function release() {
    container.removeEventListener('keydown', onKeydown);
    if (previouslyFocused instanceof HTMLElement) {
      previouslyFocused.focus();                               // (3) RESTORE focus
    }
  };
}

/** Hide the rest of the page from screen readers while a dialog is open. */
export function hideBackground(dialogEl) {
  const siblings = [...document.body.children].filter(el => el !== dialogEl);
  siblings.forEach(el => el.setAttribute('aria-hidden', 'true'));
  return () => siblings.forEach(el => el.removeAttribute('aria-hidden'));
}

/**
 * Announce a message to screen readers without moving focus.
 * Used for things a sighted user sees but a blind user would miss —
 * "12 pictures loaded", "5 results match your search".
 */
let liveRegion;

export function announce(message) {
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.className = 'sr-only';
    document.body.appendChild(liveRegion);
  }

  // Clearing first forces screen readers to re-announce identical messages
  liveRegion.textContent = '';
  setTimeout(() => { liveRegion.textContent = message; }, 50);
}

/**
 * Make a group of buttons behave like a real radio group for the keyboard:
 * arrow keys move between options, Space/Enter selects.
 * (Our star rating is a set of buttons — without this it's mouse-only.)
 */
export function makeRadioGroup(container, { onSelect }) {
  const options = [...container.querySelectorAll('[data-value]')];

  options.forEach((option, index) => {
    option.setAttribute('role', 'radio');
    option.tabIndex = index === 0 ? 0 : -1;

    option.addEventListener('keydown', (e) => {
      let next = null;

      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        next = options[(index + 1) % options.length];
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        next = options[(index - 1 + options.length) % options.length];
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        onSelect(Number(option.dataset.value));
        return;
      } else {
        return;
      }

      e.preventDefault();
      options.forEach(o => (o.tabIndex = -1));
      next.tabIndex = 0;
      next.focus();
      onSelect(Number(next.dataset.value));
    });
  });
}
