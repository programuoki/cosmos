// Structured error handling.
//
// The problem with `throw new Error('something broke')`: the caller can't tell
// a rate-limit from a network failure from a 404, so it can't respond sensibly.
// Real apps use TYPED errors so callers can branch — retry vs "wait a minute".

export class AppError extends Error {
  constructor(message, { code, cause, retryable = false } = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
    this.retryable = retryable;      // ← lets the UI decide whether to offer Retry
  }
}

export class NetworkError extends AppError {
  constructor(cause) {
    super('Could not reach the server. Check your internet connection.', {
      code: 'NETWORK', cause, retryable: true,
    });
    this.name = 'NetworkError';
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super(
      'Too many requests. Wait a minute and try again.',
      { code: 'RATE_LIMIT', retryable: true }
    );
    this.name = 'RateLimitError';
  }
}

export class NotFoundError extends AppError {
  constructor(what = 'That') {
    super(`${what} could not be found.`, { code: 'NOT_FOUND' });
    this.name = 'NotFoundError';
  }
}

export class ApiError extends AppError {
  constructor(status, body) {
    super(`The API returned an error (${status}).`, {
      code: 'API', retryable: status >= 500,     // 5xx is worth a retry; 4xx isn't
    });
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

/** Turn any thrown value into a user-facing message */
export function toMessage(error) {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}
