import type { PostHog } from "posthog-js";
import { bookingUrl, siteUrl } from "@/lib/site";

/**
 * What the site counts by name, on top of the page views and clicks PostHog records by itself.
 * newsletter_signup is an address sent, from any page's form, before it is confirmed in the inbox
 * (Kit counts those); the address itself is never passed on.
 */
export type AnalyticsEvent =
  | "call_booking_opened"
  | "email_clicked"
  | "email_copied"
  | "newsletter_signup"
  | "outbound_link_clicked"
  | "project_opened";

type Properties = Record<string, string>;

/** Where PostHog is reached: a path on this site, which next.config.ts passes on to its EU servers. */
const proxyPath = "/relay";

/** The switch that leaves one browser out: open the site once with ?analytics=off (or =on to undo). */
const optOutKey = "analytics";

let client: PostHog | null = null;
let running = false;
const waiting: [AnalyticsEvent, Properties | undefined][] = [];

/** Counts an event. Before PostHog has loaded it waits; where analytics is off it does nothing. */
export function track(event: AnalyticsEvent, properties?: Properties) {
  if (!running) return;
  if (client) client.capture(event, properties);
  else waiting.push([event, properties]);
}

/** The event a click on a link stands for, or null for an ordinary move around the site. */
export function linkEvent(href: string): [AnalyticsEvent, Properties] | null {
  const url = new URL(href, siteUrl);
  if (url.protocol === "mailto:") return ["email_clicked", {}];
  if (!url.protocol.startsWith("http")) return null;
  if (url.origin === new URL(siteUrl).origin) {
    const project = url.pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1];
    return project ? ["project_opened", { project }] : null;
  }
  const address = url.origin + url.pathname;
  return address === bookingUrl ? ["call_booking_opened", {}] : ["outbound_link_clicked", { url: address }];
}

/**
 * Starts PostHog without cookies or any other storage, so the site needs no consent banner:
 * visitors are told apart by a hash made on PostHog's servers that changes every day. Only on the
 * live address, so development, previews and tests never count, and only once the page has loaded,
 * so it takes nothing from the first paint. Session recordings don't exist in this mode.
 */
export function startAnalytics() {
  const token = process.env.NEXT_PUBLIC_POSTHOG_TOKEN;
  if (!token || location.hostname !== new URL(siteUrl).hostname || optedOut()) return;
  running = true;

  // One listener for every link, so a new one is counted without having to remember to. `auxclick`
  // is the middle button, which opens a link in a new tab.
  const onClick = (event: MouseEvent) => {
    if (event.type === "auxclick" && event.button !== 1) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    const found = link && linkEvent(link.getAttribute("href") ?? "");
    if (!found) return;
    // Where on the page: the homepage's left column, the foot of the other pages, or the page itself.
    const placement = link.closest("aside") ? "sidebar" : link.closest("footer") ? "footer" : "page";
    track(found[0], { ...found[1], placement });
  };
  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);

  const load = () => {
    import("posthog-js").then(({ default: posthog }) => {
      posthog.init(token, {
        api_host: proxyPath,
        ui_host: "https://eu.posthog.com",
        defaults: "2026-08-30",
        cookieless_mode: "always",
        person_profiles: "never",
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_feature_flags: true,
      });
      client = posthog;
      for (const [event, properties] of waiting.splice(0)) posthog.capture(event, properties);
    }, () => {
      // The script didn't arrive (offline, or blocked): the visit goes uncounted.
      running = false;
      waiting.length = 0;
    });
  };
  if (document.readyState === "complete") load();
  else window.addEventListener("load", load, { once: true });
}

function optedOut() {
  try {
    const choice = new URLSearchParams(location.search).get("analytics");
    if (choice === "off") localStorage.setItem(optOutKey, "off");
    if (choice === "on") localStorage.removeItem(optOutKey);
    if (choice === "off" || choice === "on") console.info(`Analytics is ${choice} in this browser.`);
    return localStorage.getItem(optOutKey) === "off";
  } catch {
    return false; // storage is blocked
  }
}
