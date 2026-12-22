/*
 * The newsletter's list, kept at Buttondown (docs.buttondown.com/api-subscribers-create). A new
 * address gets an email from them with a link to confirm it, and is on the list only after that.
 */

export type SubscribeResult = "sent" | "invalid" | "closed" | "failed";

/** The answers that mean something is wrong with the address itself. */
const badAddress = new Set(["email_invalid", "email_empty", "email_blocked"]);
/** An address that is on the list, or was once. Not told apart from a new one, so nobody can use
    the form to find out who reads the newsletter. */
const known = new Set(["email_already_exists", "subscriber_already_exists", "subscriber_suppressed", "subscriber_blocked"]);

/** Asks Buttondown to add an address. `ip` is the visitor's, which it uses to stop spam. */
export async function subscribe(address: string, ip?: string): Promise<SubscribeResult> {
  const key = process.env.BUTTONDOWN_API_KEY?.trim();
  if (!key) return "closed";
  const email = address.trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "invalid";

  try {
    const response = await fetch("https://api.buttondown.com/v1/subscribers", {
      method: "POST",
      headers: { Authorization: `Token ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email_address: email, ...(ip && { ip_address: ip }) }),
      cache: "no-store",
    });
    if (response.ok) return "sent";
    const { code = "" } = (await response.json().catch(() => ({}))) as { code?: string };
    if (known.has(code)) return "sent";
    if (badAddress.has(code)) return "invalid";
    /* The code only: the longer answer can repeat the visitor's address, which has no place in a log. */
    console.error(`Newsletter sign-up failed: ${response.status} ${code}`);
  } catch (error) {
    console.error("Newsletter sign-up failed:", error instanceof Error ? error.message : "unknown");
  }
  return "failed";
}
