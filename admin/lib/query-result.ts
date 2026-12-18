import { ApiError } from "./transport";

const TRANSIENT_STATUSES = new Set([408, 425, 500, 502, 503, 504]);

export function isTransientApiError(error: unknown) {
  if (error instanceof ApiError) {
    return error.status === 0 || TRANSIENT_STATUSES.has(error.status);
  }
  return error instanceof TypeError;
}

export function retryApiQuery(failureCount: number, error: unknown) {
  return failureCount < 7 && isTransientApiError(error);
}

export function apiRetryDelay(retryCount: number) {
  return Math.min(1000 * 2 ** retryCount, 10_000);
}
