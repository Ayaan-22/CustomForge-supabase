import { describe, expect, it } from "vitest";
import { apiRetryDelay, RequestError, retryQuery } from "@/lib/query-result";

describe("transient API query recovery", () => {
  it("retries bounded transient transport and gateway errors", () => {
    expect(retryQuery(0, new RequestError("unavailable", 0))).toBe(true);
    expect(retryQuery(0, new RequestError("gateway", 502))).toBe(true);
    expect(retryQuery(6, new RequestError("gateway", 503))).toBe(true);
    expect(retryQuery(7, new RequestError("gateway", 503))).toBe(false);
  });

  it("does not retry caller or authorization errors", () => {
    expect(retryQuery(0, new RequestError("missing", 404))).toBe(false);
    expect(retryQuery(0, new RequestError("unauthorized", 401))).toBe(false);
    expect(retryQuery(0, new RequestError("limited", 429))).toBe(false);
  });

  it("uses exponential delays with a fixed cap", () => {
    expect([0, 1, 2, 3, 4, 5].map(apiRetryDelay)).toEqual([
      1000, 2000, 4000, 8000, 10_000, 10_000,
    ]);
  });
});
