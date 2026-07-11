/**
 * Typed DOM helpers.
 *
 * The problem: `document.getElementById('search')` returns
 * `HTMLElement | null`. So every single use needs a null check, and even
 * then it's an HTMLElement — you can't read `.value` off it, because a
 * generic element has no `.value`. Only an HTMLInputElement does.
 *
 * The vanilla code just... assumed. `searchInput.value` worked because the
 * element happened to exist and happened to be an input. Rename an id in
 * the HTML and the app breaks at runtime, silently, with
 * "Cannot read properties of null".
 *
 * These helpers make that a loud, immediate failure instead.
 */

/** Get an element by id, or throw. If the id is wrong you find out AT STARTUP. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (element === null) {
    throw new Error(`Element #${id} not found. Check the id in index.html.`);
  }
  return element as T;
}

export function query<T extends HTMLElement = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`No element matches "${selector}".`);
  }
  return element;
}

export function queryAll<T extends HTMLElement = HTMLElement>(selector: string): T[] {
  return [...document.querySelectorAll<T>(selector)];
}

/**
 * Create an element with attributes and children in one call.
 *
 * The generic `K extends keyof HTMLElementTagNameMap` is what makes this
 * type-safe: `el('img', { src: '...' })` compiles, but `el('div', { src })`
 * is an error, because a div has no `src`. The tag name determines which
 * properties are legal.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);

  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') {
      element.className = String(value);
    } else if (value !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (element as any)[key] = value;
    }
  }

  for (const child of children) {
    element.append(child);
  }

  return element;
}

export function show(element: HTMLElement): void {
  element.classList.remove('hidden');
}

export function hide(element: HTMLElement): void {
  element.classList.add('hidden');
}

export function clear(element: HTMLElement): void {
  element.replaceChildren();
}
