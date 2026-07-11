// Keyboard shortcuts.
//
// Two things worth learning here:
//   1. A single listener on `document` handles every shortcut. You do NOT
//      add a listener per key — that's what event bubbling is for.
//   2. You must NOT hijack keys while the user is typing in a field.
//      Pressing "/" inside a textarea should type a slash, not open search.

const shortcuts = new Map();

/** register('/', () => searchInput.focus()) */
export function register(key, handler, description = '') {
  shortcuts.set(key.toLowerCase(), { handler, description });
}

export function getShortcuts() {
  return [...shortcuts.entries()].map(([key, { description }]) => ({ key, description }));
}

function isTyping(target) {
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function initShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Never steal keys from a form field...
    if (isTyping(e.target)) {
      // ...except Escape, which should always blur/close.
      if (e.key === 'Escape') e.target.blur();
      return;
    }

    // Don't fight the browser's own shortcuts (Ctrl+F, Cmd+R…)
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const entry = shortcuts.get(e.key.toLowerCase());
    if (entry) {
      e.preventDefault();
      entry.handler(e);
    }
  });
}
