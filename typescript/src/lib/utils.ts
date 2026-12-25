/** Pure helpers, now with types. */

/** HTML from an API → plain text (lesson 11) */
export function toText(html: string): string {
  const page = new DOMParser().parseFromString(html, 'text/html');
  return (page.body.textContent ?? '').trim();
}

/**
 * With noUncheckedIndexedAccess, `split('T')[0]` is `string | undefined` — the
 * compiler will NOT let us pretend the index always exists. So we handle it.
 */
export function toDateParam(date: Date): string {
  const iso = date.toISOString().split('T')[0];   // string | undefined
  if (iso === undefined) throw new Error('Could not format date');
  return iso;                                       // narrowed to string here
}

/**
 * Exhaustiveness check.
 *
 * Call this in the `default` branch of a switch over a union. If you later add
 * a member to the union and forget to handle it, `value` is no longer `never`
 * and this becomes a COMPILE error — pointing you straight at the switch you
 * forgot to update. "I added a case and forgot to handle it somewhere" becomes
 * impossible.
 */
export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}

/**
 * A generic. `debounce` preserves the argument types of whatever you pass it,
 * so the returned function is still type-checked at the call site. A non-generic
 * `(fn: Function)` would throw all that away.
 */
export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delay = 250,
): (...args: Args) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * getElementById returns `HTMLElement | null`: the id may not be in the page.
 * Here a wrong id stops the app at once, with a clear message. The caller says
 * what kind of element it is: byId<HTMLInputElement>('search').
 */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`No element with id "${id}" in index.html`);
  return element as T;
}

export function formatDateHuman(date: string, long = false): string {
  return new Date(date).toLocaleDateString(undefined,
    long ? { year: 'numeric', month: 'long', day: 'numeric' } : undefined);
}

export function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + '…' : text;
}

export function showStatus(el: HTMLElement, message: string): void {
  el.innerHTML = '';
  const p = document.createElement('p');
  p.className = 'status';
  p.textContent = message;
  el.appendChild(p);
}
