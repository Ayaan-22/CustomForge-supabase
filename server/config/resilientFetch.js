const RETRYABLE_STATUSES = new Set([408, 425, 500, 502, 503, 504]);
const DEFAULT_RETRY_DELAYS_MS = [250, 750];

const pause = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * Bound Supabase HTTP requests and retry only idempotent reads. PostgREST uses
 * HTTP rather than a long-lived database socket, so the next fetch naturally
 * opens a fresh connection after a stale/closed socket.
 */
export const createResilientFetch = ({
  fetchImpl = globalThis.fetch,
  timeoutMs = 10_000,
  retryDelaysMs = DEFAULT_RETRY_DELAYS_MS,
} = {}) => async (input, init = {}) => {
  const method = String(init.method || "GET").toUpperCase();
  const retrySafe = method === "GET" || method === "HEAD";

  for (let attempt = 0; ; attempt += 1) {
    if (init.signal?.aborted) throw init.signal.reason;
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const signal = init.signal
      ? AbortSignal.any([init.signal, timeoutSignal])
      : timeoutSignal;

    try {
      const response = await fetchImpl(input, { ...init, signal });
      const retryStatus = RETRYABLE_STATUSES.has(response.status);
      if (!retrySafe || !retryStatus || attempt >= retryDelaysMs.length) {
        return response;
      }
      await response.body?.cancel().catch(() => {});
    } catch (error) {
      if (!retrySafe || init.signal?.aborted || attempt >= retryDelaysMs.length) {
        throw error;
      }
    }

    await pause(retryDelaysMs[attempt]);
  }
};
