/**
 * Typed errors.
 *
 * The `retryable` flag is what lets a caller respond intelligently:
 * retry a network blip, but tell the user to get their own API key
 * on a rate limit. Without types, a caller could read `.retryable`
 * on an error that doesn't have it and get `undefined` — silently
 * treating a retryable failure as permanent.
 */

export class AppError extends Error {
  readonly code: string;
  readonly retryable: boolean;

  constructor(message: string, code: string, retryable = false) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.retryable = retryable;
  }
}

export class NetworkError extends AppError {
  constructor() {
    super('Could not reach the server. Check your connection.', 'NETWORK', true);
    this.name = 'NetworkError';
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super(
      "Too many requests. NASA's DEMO_KEY allows about 30 per hour — " +
        'get your own free key at api.nasa.gov.',
      'RATE_LIMIT',
      true,
    );
    this.name = 'RateLimitError';
  }
}

export class NotFoundError extends AppError {
  constructor(what = 'That') {
    super(`${what} could not be found.`, 'NOT_FOUND', false);
    this.name = 'NotFoundError';
  }
}

export class ApiError extends AppError {
  readonly status: number;

  constructor(status: number) {
    super(`The API returned an error (${status}).`, 'API', status >= 500);
    this.name = 'ApiError';
    this.status = status;
  }
}

export class StorageError extends AppError {
  constructor() {
    super('Could not save. Your browser storage may be full or blocked.', 'STORAGE', false);
    this.name = 'StorageError';
  }
}

/**
 * Note the parameter type: `unknown`, not `any`.
 *
 * In a `catch (error)` block TypeScript types the error as `unknown`,
 * because any value can be thrown — `throw 42` is legal JavaScript.
 * `unknown` forces you to narrow before using it. `any` would happily
 * let you write `error.message` on a number and crash at runtime.
 */
export function toMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

export function isRetryable(error: unknown): boolean {
  return error instanceof AppError && error.retryable;
}

export function reportError(error: unknown, context: Record<string, unknown> = {}): void {
  const details =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { value: error };

  console.error('[Cosmos]', { ...details, ...context });
  // Production: Sentry.captureException(error, { extra: context });
}
