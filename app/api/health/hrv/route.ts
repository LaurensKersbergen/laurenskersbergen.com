import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { ingestToken, refusal } from "@/lib/health/auth";
import { googleClient, markLogged, readingsToLog, sync } from "@/lib/health/google";
import { HEALTH_TAG } from "@/lib/health/store";

/*
 * Heart rate variability on its way from Google Health to Apple Health. Only an iPhone can write to
 * Apple Health, so a shortcut there does it, with the same "Authorization: Bearer" header as
 * Health Auto Export:
 *
 * GET gives the readings Apple Health is missing: { readings: [{ date, ms }], through }.
 * POST { through }, once they are written, so the next GET leaves them out. A run that stops
 *   halfway sends no POST and gets the same readings again, rather than losing them.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

function refuse(request: Request) {
  const expected = ingestToken();
  if (!expected || !googleClient()) return answer({ error: "Google Health isn't set up on this deployment" }, 503);
  const reason = refusal(request, expected);
  return reason ? answer({ error: reason }, 401) : undefined;
}

export async function GET(request: Request) {
  const refused = refuse(request);
  if (refused) return refused;
  try {
    const saved = await sync();
    if (saved === undefined) return answer({ error: "Google Health isn't connected yet: open /api/health/google" }, 409);
    if (saved) revalidateTag(HEALTH_TAG);
    const readings = await readingsToLog();
    return answer({ readings, through: readings.at(-1)?.date.slice(0, 10) ?? "" });
  } catch (error) {
    console.error("Reading Google Health failed:", error);
    return answer({ error: error instanceof Error ? error.message : "Could not read Google Health" }, 502);
  }
}

export async function POST(request: Request) {
  const refused = refuse(request);
  if (refused) return refused;
  const body = (await request.json().catch(() => undefined)) as { through?: unknown } | undefined;
  const through = body?.through;
  /* With nothing to write there is no day to mark; the shortcut still sends its POST. */
  if (through === "") return answer({ logged: null });
  if (typeof through !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(through)) return answer({ error: "Expected { through: \"YYYY-MM-DD\" }" }, 400);
  try {
    await markLogged(through);
    return answer({ logged: through });
  } catch (error) {
    console.error("Marking HRV as logged failed:", error);
    return answer({ error: "Could not save" }, 502);
  }
}
