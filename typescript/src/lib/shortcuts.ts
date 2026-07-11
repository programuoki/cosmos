/**
 * Keyboard shortcuts.
 *
 * One listener on `document` handles every shortcut — that's what event
 * bubbling is for. And we never steal keys while the user is typing.
 */

interface Shortcut {
  handler: () => void;
  description: string;
}

const shortcuts = new Map<string, Shortcut>();

export function register(key: string, handler: () => void, description = ''): void {
  shortcuts.set(key.toLowerCase(), { handler, description });
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable
  );
}

export function initShortcuts(): void {
  document.addEventListener('keydown', (event) => {
    if (isTyping(event.target)) {
      if (event.key === 'Escape' && event.target instanceof HTMLElement) {
        event.target.blur();
      }
      return;
    }

    // Don't fight the browser's own shortcuts.
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const shortcut = shortcuts.get(event.key.toLowerCase());
    if (shortcut) {
      event.preventDefault();
      shortcut.handler();
    }
  });
}
