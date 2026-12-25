import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { subscribe } from "./newsletter";

/** Stands in for Kit and Upstash: `answers` by the end of the address asked, 201 for the rest. */
function network(answers: Record<string, [number, object]> = {}) {
  const calls: { url: string; headers: Record<string, string>; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(init.body as string) });
    const [, [status, body]] = Object.entries(answers).find(([end]) => url.endsWith(end)) ?? ["", [201, {}]];
    return new Response(JSON.stringify(body), { status });
  });
  return calls;
}

beforeEach(() => {
  vi.stubEnv("KIT_API_KEY", "test-key");
  vi.stubEnv("KIT_FORM_ID", "41");
  for (const name of ["STORAGE_HEALTH_METRICS_KV_REST_API_URL", "KV_REST_API_URL", "UPSTASH_REDIS_REST_URL"]) vi.stubEnv(name, undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("subscribe", () => {
  it("adds the address as unconfirmed first, then to the form that emails the link", async () => {
    const calls = network();
    expect(await subscribe(" jo@example.com ")).toBe("sent");
    expect(calls.map(({ url, body }) => [url, body])).toEqual([
      ["https://api.kit.com/v4/subscribers", { email_address: "jo@example.com", state: "inactive" }],
      ["https://api.kit.com/v4/forms/41/subscribers", { email_address: "jo@example.com" }],
    ]);
    expect(calls[0].headers["X-Kit-Api-Key"]).toBe("test-key");
  });

  it("answers a known address the same as a new one", async () => {
    network({ "/v4/subscribers": [200, {}], "/forms/41/subscribers": [200, {}] });
    expect(await subscribe("jo@example.com")).toBe("sent");
  });

  it.each(["KIT_API_KEY", "KIT_FORM_ID"])("says it is closed, and sends nothing, without %s", async (name) => {
    vi.stubEnv(name, "");
    const calls = network();
    expect(await subscribe("jo@example.com")).toBe("closed");
    expect(calls).toEqual([]);
  });

  it("tells a wrong address from a failure", async () => {
    network({ "/v4/subscribers": [422, { errors: ["Email address is invalid"] }] });
    expect(await subscribe("jo@example.com")).toBe("invalid");
    expect(await subscribe("jo@example")).toBe("invalid");
    network({ "/v4/subscribers": [403, { missing_scopes: ["subscribers:unsubscribe"] }] });
    expect(await subscribe("jo@example.com")).toBe("failed");
    network({ "/forms/41/subscribers": [404, { errors: ["Not Found"] }] });
    expect(await subscribe("jo@example.com")).toBe("failed");
  });

  it("stops one visitor after five tries, and never stores the IP itself", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://redis.test");
    vi.stubEnv("KV_REST_API_TOKEN", "t");
    let calls = network({ "redis.test": [200, { result: 5 }] });
    expect(await subscribe("jo@example.com", "203.0.113.7")).toBe("sent");
    expect(JSON.stringify(calls)).not.toContain("203.0.113.7");
    calls = network({ "redis.test": [200, { result: 6 }] });
    expect(await subscribe("jo@example.com", "203.0.113.7")).toBe("busy");
    expect(calls.some((call) => call.url.includes("kit.com"))).toBe(false);
  });

  it("still signs people up when the counter is down", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://redis.test");
    vi.stubEnv("KV_REST_API_TOKEN", "t");
    network({ "redis.test": [500, { error: "down" }] });
    expect(await subscribe("jo@example.com", "203.0.113.7")).toBe("sent");
  });

  it("keeps the address out of the log", async () => {
    network({ "/forms/41/subscribers": [422, { errors: ["jo@example.com is wrong"] }] });
    expect(await subscribe("jo@example.com")).toBe("failed");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("jo@example.com");
  });
});
