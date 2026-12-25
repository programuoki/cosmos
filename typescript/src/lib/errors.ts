// js/errors.js, now with types. The classes are the same as in lesson 13.

export class AppError extends Error {
  readonly retryable: boolean;       // worth trying again?

  constructor(message: string, retryable = false) {
    super(message);
    this.name = 'AppError';
    this.retryable = retryable;
  }
}

export class NetworkError extends AppError {
  constructor() {
    super('Could not reach the server. Check your internet connection.', true);
    this.name = 'NetworkError';
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super('Too many requests. Wait a minute and try again.', true);
    this.name = 'RateLimitError';
  }
}

export class NotFoundError extends AppError {
  constructor(what = 'That') {
    super(`${what} could not be found.`);
    this.name = 'NotFoundError';
  }
}

export class ApiError extends AppError {
  constructor(status: number) {
    super(`The API returned an error (${status}).`, status >= 500);
    this.name = 'ApiError';
  }
}

/**
 * `unknown`, NOT `any`: JavaScript lets you throw anything — `throw 42` is legal.
 * `unknown` forces us to check what we caught before we use it.
 */
export function toMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}
