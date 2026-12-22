import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { subscribe } from "./newsletter";

const answer = (status: number, body: object = {}) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  vi.stubEnv("BUTTONDOWN_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("subscribe", () => {
  it("sends the address and the visitor's IP, and nothing that skips confirming", async () => {
    const fetch = answer(201);
    vi.stubGlobal("fetch", fetch);
    expect(await subscribe(" jo@example.com ", "203.0.113.7")).toBe("sent");
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ email_address: "jo@example.com", ip_address: "203.0.113.7" });
  });

  it("says it is closed, and sends nothing, without a key", async () => {
    vi.stubEnv("BUTTONDOWN_API_KEY", "");
    const fetch = answer(201);
    vi.stubGlobal("fetch", fetch);
    expect(await subscribe("jo@example.com")).toBe("closed");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("answers a known address the same as a new one", async () => {
    vi.stubGlobal("fetch", answer(400, { code: "email_already_exists" }));
    expect(await subscribe("jo@example.com")).toBe("sent");
  });

  it("tells a wrong address from a failure", async () => {
    vi.stubGlobal("fetch", answer(400, { code: "email_invalid" }));
    expect(await subscribe("jo@example.com")).toBe("invalid");
    expect(await subscribe("jo@example")).toBe("invalid");
    vi.stubGlobal("fetch", answer(400, { code: "newsletter_not_accepting_subscribers" }));
    expect(await subscribe("jo@example.com")).toBe("failed");
    vi.stubGlobal("fetch", answer(429));
    expect(await subscribe("jo@example.com")).toBe("failed");
  });

  it("keeps the address out of the log", async () => {
    vi.stubGlobal("fetch", answer(422, { code: "invalid_input", detail: "jo@example.com is wrong" }));
    await subscribe("jo@example.com");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("jo@example.com");
  });
});
