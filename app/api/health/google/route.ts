import { NextResponse } from "next/server";
import { ingestToken, makeState, matches } from "@/lib/health/auth";
import { connectPage } from "@/lib/health/connect-page";
import { consentUrl, googleClient } from "@/lib/health/google";
import { callbackUrl } from "./callback-url";

/*
 * Connecting Google Health, once (and again if Google ever ends the access): asks for
 * HEALTH_INGEST_TOKEN, then sends the visit on to Google's own page to allow it.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ask = "Lets this site read heart rate and heart rate variability from Google Health. Fill in the value of HEALTH_INGEST_TOKEN to go on.";
const missing = "This deployment needs GOOGLE_HEALTH_CLIENT_ID, GOOGLE_HEALTH_CLIENT_SECRET, HEALTH_INGEST_TOKEN and the Upstash database first.";

export function GET() {
  return googleClient() && ingestToken() ? connectPage({ message: ask, form: true }) : connectPage({ message: missing, status: 503 });
}

export async function POST(request: Request) {
  const client = googleClient();
  const expected = ingestToken();
  if (!client || !expected) return connectPage({ message: missing, status: 503 });

  const given = (await request.formData().catch(() => undefined))?.get("token");
  if (typeof given !== "string" || !matches(given.trim(), expected)) {
    return connectPage({ message: "That isn't the value of HEALTH_INGEST_TOKEN. Try again.", form: true, status: 401 });
  }
  return NextResponse.redirect(consentUrl(client.id, callbackUrl(request), makeState(expected)), 303);
}
