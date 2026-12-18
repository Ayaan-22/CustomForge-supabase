import { describe, expect, it, vi } from "vitest";
import { createResilientFetch } from "../../config/resilientFetch.js";

describe("Supabase resilient fetch", () => {
  it("retries transient GET responses and returns the recovered response", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response("warming", { status: 503 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    const request = createResilientFetch({ fetchImpl, retryDelaysMs: [0] });

    const response = await request("https://database.example.test/rest/v1/products");

    expect(response.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it("retries network failures only for safe reads", async () => {
    const getFetch = vi.fn()
      .mockRejectedValueOnce(new TypeError("socket reset"))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    const get = createResilientFetch({ fetchImpl: getFetch, retryDelaysMs: [0] });
    expect((await get("https://database.example.test/rest/v1/products")).status).toBe(200);
    expect(getFetch).toHaveBeenCalledTimes(2);

    const postFetch = vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 }));
    const post = createResilientFetch({ fetchImpl: postFetch, retryDelaysMs: [0] });
    expect((await post("https://database.example.test/rest/v1/orders", { method: "POST", body: "{}" })).status).toBe(503);
    expect(postFetch).toHaveBeenCalledOnce();
  });

  it("stops immediately when the caller has cancelled the database request", async () => {
    const fetchImpl = vi.fn();
    const request = createResilientFetch({ fetchImpl, retryDelaysMs: [0] });
    const controller = new AbortController();
    controller.abort(new DOMException("Cancelled", "AbortError"));

    await expect(request("https://database.example.test/rest/v1/products", { signal: controller.signal }))
      .rejects.toMatchObject({ name: "AbortError" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
