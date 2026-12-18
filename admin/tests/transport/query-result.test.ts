import { describe, expect, it } from "vitest";
import { apiRetryDelay, retryApiQuery } from "@/lib/query-result";
import { ApiError } from "@/lib/transport";

describe("admin transient API query recovery", () => {
  it("retries bounded network and gateway failures only", () => {
    expect(retryApiQuery(0, new ApiError("offline", 0))).toBe(true);
    expect(retryApiQuery(0, new ApiError("gateway", 502))).toBe(true);
    expect(retryApiQuery(6, new ApiError("gateway", 503))).toBe(true);
    expect(retryApiQuery(7, new ApiError("gateway", 503))).toBe(false);
    expect(retryApiQuery(0, new ApiError("forbidden", 403))).toBe(false);
    expect(retryApiQuery(0, new ApiError("limited", 429))).toBe(false);
  });

  it("backs off exponentially with a 10 second cap", () => {
    expect([0, 1, 2, 3, 4, 5].map(apiRetryDelay)).toEqual([
      1000, 2000, 4000, 8000, 10_000, 10_000,
    ]);
  });
});
