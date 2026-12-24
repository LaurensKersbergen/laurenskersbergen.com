"use server";

import { headers } from "next/headers";
import { subscribe, type SubscribeResult } from "@/lib/newsletter";

export interface SubscribeState {
  result?: SubscribeResult;
  /** What was typed: to say where the email went, or to send it again. */
  email: string;
}

/** The newsletter form's answer. Next only accepts it from this site's own pages. */
export async function subscribeAction(_: SubscribeState, form: FormData): Promise<SubscribeState> {
  const email = String(form.get("email") ?? "").trim();
  /* A field no person sees. Whatever fills it in is a bot, and hears nothing it can learn from. */
  if (form.get("leave_empty")) return { result: "sent", email };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim();
  return { result: await subscribe(email, ip), email };
}
