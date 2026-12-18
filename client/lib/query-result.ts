import type { ApiResponse } from './apiClient';

export class RequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

// Keep the service envelope at the transport boundary, but reject failures so
// TanStack Query can run its error, retry, and optimistic rollback lifecycle.
export function requireSuccess<T>(result: ApiResponse<T>): ApiResponse<T> {
  if (result.error) throw new RequestError(result.error.message, result.error.status);
  return result;
}

const TRANSIENT_STATUSES = new Set([408, 425, 500, 502, 503, 504]);

export function isTransientRequestError(error: unknown) {
  if (error instanceof RequestError) {
    return error.status === 0 || TRANSIENT_STATUSES.has(error.status);
  }
  return error instanceof TypeError;
}

// Queries are safe reads. Mutations retain React Query's default of no retries
// so a lost response can never duplicate a checkout or other write.
export function retryQuery(failureCount: number, error: unknown) {
  return failureCount < 7 && isTransientRequestError(error);
}

export function apiRetryDelay(retryCount: number) {
  return Math.min(1000 * 2 ** retryCount, 10_000);
}
