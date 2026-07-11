// Structured error handling.
//
// The problem with `throw new Error('something broke')`: the caller can't
// tell a rate-limit from a network failure from a 404, so it can't respond
// sensibly. Enterprise code uses TYPED errors so callers can branch.

export class AppError extends Error {
  constructor(message, { code, cause, retryable = false } = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
    this.retryable = retryable;
  }
}

export class NetworkError extends AppError {
  constructor(cause) {
    super('Could not reach the server. Check your connection.', {
      code: 'NETWORK',
      cause,
      retryable: true,
    });
    this.name = 'NetworkError';
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super(
      'Too many requests. NASA\'s DEMO_KEY allows only ~30 per hour — ' +
      'get your own free key at api.nasa.gov.',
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
      code: 'API',
      retryable: status >= 500,
    });
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export class StorageError extends AppError {
  constructor(cause) {
    super(
      'Could not save. Your browser storage may be full or blocked ' +
      '(private browsing often disables it).',
      { code: 'STORAGE', cause }
    );
    this.name = 'StorageError';
  }
}

/** Turn any thrown value into a user-facing message */
export function toMessage(error) {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

/**
 * Where an enterprise app would send errors to Sentry / Datadog.
 * One place to hook in — everything reports through here.
 */
export function reportError(error, context = {}) {
  console.error('[Cosmos]', error.name || 'Error', {
    message: error.message,
    code: error.code,
    ...context,
    stack: error.stack,
  });

  // In production this would be:
  //   Sentry.captureException(error, { extra: context });
}

/**
 * Catch errors nothing else caught, so the app never dies silently.
 */
export function installGlobalHandlers(onError) {
  window.addEventListener('error', (event) => {
    reportError(event.error || new Error(event.message), { type: 'uncaught' });
    onError?.(event.error);
  });

  window.addEventListener('unhandledrejection', (event) => {
    reportError(event.reason || new Error('Unhandled promise rejection'), {
      type: 'unhandled-rejection',
    });
    onError?.(event.reason);
  });
}
