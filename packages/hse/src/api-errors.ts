export function errorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object' || !('status' in error)) {
    return undefined;
  }
  return typeof error.status === 'number' ? error.status : undefined;
}

export function errorMessage(error: unknown, fallback = 'The request failed.') {
  if (!error || typeof error !== 'object') {
    return fallback;
  }

  if ('message' in error) {
    const message = error.message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
    if (message && typeof message === 'object' && 'errors' in message) {
      const errors = message.errors;
      if (errors && typeof errors === 'object') {
        const messages = Object.values(errors).filter(
          (value): value is string => typeof value === 'string',
        );
        if (messages.length > 0) {
          return messages.join(', ');
        }
      }
    }
  }

  if ('errors' in error && error.errors && typeof error.errors === 'object') {
    const messages = Object.values(error.errors).filter(
      (value): value is string => typeof value === 'string',
    );
    if (messages.length > 0) {
      return messages.join(', ');
    }
  }

  return fallback;
}

/**
 * The message of a failed mutation.
 *
 * The message comes from the state of the mutation of TanStack Query, so a
 * screen never keeps a copy of the error of a request.
 */
export function mutationError(
  mutation: { isError: boolean; error: unknown },
  fallback = 'The action could not be completed.',
): string | undefined {
  return mutation.isError ? errorMessage(mutation.error, fallback) : undefined;
}

/** The success envelope the backend wraps every payload in. */
export type ApiEnvelope<T> = {
  status: true;
  path: string;
  statusCode: number;
  result: T;
};

/**
 * Detects the backend's success envelope.
 *
 * The check is deliberately strict: a payload is only an envelope when it
 * carries every envelope field with the expected type. Better Auth answers
 * are not enveloped, so they must survive untouched.
 */
export function isApiEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Partial<ApiEnvelope<unknown>>;
  return (
    candidate.status === true &&
    typeof candidate.statusCode === 'number' &&
    typeof candidate.path === 'string' &&
    'result' in candidate
  );
}

/**
 * Returns the payload the backend wrapped in its response envelope.
 *
 * Values that are not an envelope are returned unchanged, so the helper is
 * safe to apply to any response.
 */
export function unwrap<T>(value: T | ApiEnvelope<T>): T {
  if (isApiEnvelope(value)) {
    return value.result as T;
  }
  return value as T;
}
