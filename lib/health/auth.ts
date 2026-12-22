import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";

/*
 * Who may touch the health data: whoever has HEALTH_INGEST_TOKEN. The phone sends it as a header;
 * connecting Google Health (app/api/health/google) asks for it in a form.
 */

/* Trimmed: a value pasted into Vercel easily brings a space or a line break along. */
export const ingestToken = () => process.env.HEALTH_INGEST_TOKEN?.trim() || undefined;

/** Compares as hashes, so the time taken says nothing about the token. */
export function matches(given: string, expected: string) {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * What is wrong with a request's Authorization header, or undefined if nothing is. "Bearer <token>"
 * in any case, or the token alone, as some apps send it. The answer says which part was wrong,
 * never anything about the token itself.
 */
export function refusal(request: Request, expected: string) {
  const given = (request.headers.get("authorization") ?? "").trim().replace(/^bearer\s+/i, "").trim();
  if (!given) return "Unauthorized: no Authorization header arrived. Use the address with www: a redirect drops the header.";
  if (!matches(given, expected)) return "Unauthorized: the token doesn't match HEALTH_INGEST_TOKEN.";
  return undefined;
}

/*
 * The state that goes to Google and back while connecting. It is signed with the token, so the
 * callback only accepts a visit that began with someone who has it: without this, anyone could
 * finish the last step with a Google account of their own and put their readings on the page.
 */
const STATE_MINUTES = 10;
const sign = (value: string, secret: string) => createHmac("sha256", secret).update(`google-health-state:${value}`).digest("base64url");

export function makeState(secret: string, now = Date.now()) {
  const value = `${now + STATE_MINUTES * 60000}.${randomBytes(16).toString("base64url")}`;
  return `${value}.${sign(value, secret)}`;
}

export function validState(state: string | null, secret: string, now = Date.now()) {
  const [expires, nonce, signature] = (state ?? "").split(".");
  if (!expires || !nonce || !signature) return false;
  return matches(signature, sign(`${expires}.${nonce}`, secret)) && Number(expires) > now;
}
