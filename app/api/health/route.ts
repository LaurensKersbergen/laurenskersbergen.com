import { createHash, timingSafeEqual } from "crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { parseExport } from "@/lib/health/parse";
import { HEALTH_TAG, hasStore, saveFields } from "@/lib/health/store";

/*
 * Where Health Auto Export (iOS) posts Apple Health data: a REST API automation in JSON, with the
 * header "Authorization: Bearer <HEALTH_INGEST_TOKEN>". Each post overwrites the days it carries,
 * so sending the same week twice is harmless. The health pages then redraw on their next visit.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Compares as hashes, so the time taken says nothing about the token. */
function matches(given: string, expected: string) {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  /* Trimmed: a value pasted into Vercel easily brings a space or a line break along. */
  const expected = process.env.HEALTH_INGEST_TOKEN?.trim();
  if (!expected || !hasStore()) {
    return NextResponse.json({ error: "Health ingest isn't set up on this deployment" }, { status: 503 });
  }

  /* "Bearer <token>" in any case, or the token alone, as some apps send it. The answer says
     which part was wrong, never anything about the token itself. */
  const header = (request.headers.get("authorization") ?? "").trim();
  const given = header.replace(/^bearer\s+/i, "").trim();
  if (!given) {
    return NextResponse.json({ error: "Unauthorized: no Authorization header arrived. Use https://www.laurenskersbergen.com/api/health: a redirect drops the header." }, { status: 401 });
  }
  if (!matches(given, expected)) {
    return NextResponse.json({ error: "Unauthorized: the token doesn't match HEALTH_INGEST_TOKEN." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON from Health Auto Export" }, { status: 400 });
  }

  const { fields, counts } = parseExport(body);
  try {
    await saveFields(fields);
  } catch (error) {
    console.error("Health ingest could not save:", error);
    return NextResponse.json({ error: "Could not save" }, { status: 502 });
  }
  if (Object.keys(fields).length) revalidateTag(HEALTH_TAG);

  return NextResponse.json({ saved: counts }, { headers: { "Cache-Control": "no-store" } });
}
