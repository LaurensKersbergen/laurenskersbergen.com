import { revalidateTag } from "next/cache";
import { ingestToken, validState } from "@/lib/health/auth";
import { connectPage } from "@/lib/health/connect-page";
import { connect, googleClient, sync } from "@/lib/health/google";
import { HEALTH_TAG } from "@/lib/health/store";
import { callbackUrl } from "../callback-url";

/* Where Google sends the visit back after its permission page: keeps the access, and reads the past year. */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = ingestToken();
  if (!googleClient() || !secret) return connectPage({ message: "Google Health isn't set up on this deployment.", status: 503 });

  const params = new URL(request.url).searchParams;
  if (!validState(params.get("state"), secret)) {
    return connectPage({ message: "This step expired or didn't start here. Start again at /api/health/google.", status: 400 });
  }
  const code = params.get("code");
  if (!code) return connectPage({ message: "Google Health wasn't connected: access wasn't allowed on Google's page.", status: 400 });

  try {
    await connect(code, callbackUrl(request));
    const days = (await sync(400)) ?? 0;
    if (days) revalidateTag(HEALTH_TAG);
    return connectPage({
      message: days ? `Connected. Read ${days} ${days === 1 ? "day" : "days"} of heart rate variability.` : "Connected, but Google Health has no heart rate variability from a Fitbit or Pixel Watch yet.",
    });
  } catch (error) {
    console.error("Connecting Google Health failed:", error);
    return connectPage({ message: error instanceof Error ? error.message : "Something went wrong. Try again.", status: 502 });
  }
}
