/** Pure helpers. */

export function formatDate(date: string, long = false): string {
  const options: Intl.DateTimeFormatOptions | undefined = long
    ? { year: 'numeric', month: 'long', day: 'numeric' }
    : undefined;
  return new Date(date).toLocaleDateString(undefined, options);
}

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

/**
 * Note the generic. `debounce` preserves the argument types of whatever
 * you pass it — so the returned function is still type-checked at the
 * call site. A non-generic `(fn: Function)` would throw all that away.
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
 * Exhaustiveness check.
 *
 * Call this in the `default` branch of a switch over a union. If you later
 * add a member to the union and forget to handle it, `value` will no longer
 * be `never` and this becomes a COMPILE error — pointing you straight at
 * the switch you forgot to update.
 *
 * This is how you make "I added a case and forgot to handle it somewhere"
 * impossible.
 */
export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}
