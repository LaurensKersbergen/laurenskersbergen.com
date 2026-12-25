import { createHash } from "crypto";
import { command, upstash } from "@/lib/upstash";

/*
 * The newsletter's list, kept at Kit (developers.kit.com). A new address is added as unconfirmed
 * and then to the website's form there, which makes Kit email it a link to confirm. That order
 * matters: added any other way, an address is on the list without anyone having confirmed it.
 *
 * KIT_API_KEY needs two permissions: "Add and update subscribers", and "Unsubscribe subscribers",
 * which Kit asks for to add someone who isn't confirmed. KIT_FORM_ID is the number in the form's
 * address in Kit. The form there has to send its confirmation email and not confirm by itself.
 */

export type SubscribeResult = "sent" | "invalid" | "busy" | "closed" | "failed";

/** How often one visitor can send the form in an hour. Kit doesn't check for spam here itself. */
const TRIES = 5;

/** Whether this visitor has sent the form too often. Counts a hash of the IP, kept for an hour. */
async function tooOften(ip: string | undefined, salt: string) {
  if (!ip || !upstash()) return false;
  try {
    const key = `subscribe:${createHash("sha256").update(salt + ip).digest("hex")}`;
    await command(["SET", key, 0, "EX", 3600, "NX"]);
    return Number(await command(["INCR", key])) > TRIES;
  } catch (error) {
    /* A broken counter is no reason to turn a reader away. */
    console.error("Newsletter tries could not be counted:", error instanceof Error ? error.message : "unknown");
    return false;
  }
}

/** Asks Kit to add an address and send it the link to confirm. `ip` is the visitor's. An address
    that is on the list already gets the same answer as a new one, so nobody can use the form to
    find out who reads the newsletter. */
export async function subscribe(address: string, ip?: string): Promise<SubscribeResult> {
  const key = process.env.KIT_API_KEY?.trim();
  const form = process.env.KIT_FORM_ID?.trim();
  if (!key || !form) return "closed";
  const email = address.trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "invalid";
  if (await tooOften(ip, key)) return "busy";

  const post = (path: string, body: object) =>
    fetch(`https://api.kit.com/v4/${path}`, {
      method: "POST",
      headers: { "X-Kit-Api-Key": key, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });

  try {
    /* Leaves the state of an address Kit already knows as it is. */
    const added = await post("subscribers", { email_address: email, state: "inactive" });
    if (added.status === 422) return "invalid";
    const joined = added.ok ? await post(`forms/${encodeURIComponent(form)}/subscribers`, { email_address: email }) : added;
    if (joined.ok) return "sent";
    /* The status only: Kit's longer answer can repeat the address, which has no place in a log. */
    console.error(`Newsletter sign-up failed: Kit answered ${joined.status} ${joined === added ? "adding the address" : "adding it to the form"}`);
  } catch (error) {
    console.error("Newsletter sign-up failed:", error instanceof Error ? error.message : "unknown");
  }
  return "failed";
}
