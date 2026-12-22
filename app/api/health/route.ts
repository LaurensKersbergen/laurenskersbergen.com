import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { ingestToken, refusal } from "@/lib/health/auth";
import { syncSoon } from "@/lib/health/google";
import { parseExport } from "@/lib/health/parse";
import { HEALTH_TAG, hasStore, saveFields } from "@/lib/health/store";

/*
 * Where Health Auto Export (iOS) posts Apple Health data: a REST API automation in JSON, with the
 * header "Authorization: Bearer <HEALTH_INGEST_TOKEN>". Each post overwrites the days it carries,
 * so sending the same week twice is harmless. The health pages then redraw on their next visit.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const expected = ingestToken();
  if (!expected || !hasStore()) {
    return NextResponse.json({ error: "Health ingest isn't set up on this deployment" }, { status: 503 });
  }

  const reason = refusal(request, expected);
  if (reason) return NextResponse.json({ error: reason }, { status: 401 });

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
  /* The phone's posts double as the clock for the one reading that comes from Google instead. */
  const fromGoogle = await syncSoon();
  if (Object.keys(fields).length || fromGoogle) revalidateTag(HEALTH_TAG);

  return NextResponse.json({ saved: counts }, { headers: { "Cache-Control": "no-store" } });
}
