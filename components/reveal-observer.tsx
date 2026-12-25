"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** When site.css shows every block anyway, in case this never runs. */
const REVEAL_FALLBACK_MS = 1500;

/** Blocks that reveal, leaving out the kit's own data-reveal inside Stageshow scenes. */
const REVEALS = "[data-reveal]:not(.ss-stage [data-reveal])";

/** On <html> while someone goes back to a page: nothing is hidden and nothing plays (site.css). */
const STILL = "data-reveal-still";

/**
 * Marks a block as in. One that was in view when the page opened is already playing its entrance
 * (components/reveal-on-load.tsx started it before React was ready): once that, and the
 * transition this mark starts underneath it, have ended, the entrance is let go and the block
 * rests on its own styles.
 */
function markIn(element: Element) {
  element.setAttribute("data-in", "");
  const playing = element.getAnimations().filter((animation) => animation.id === "reveal");
  if (!playing.length) return;
  Promise.all(element.getAnimations().map((animation) => animation.finished))
    .catch(() => undefined)
    .then(() => playing.forEach((animation) => animation.cancel()));
}

/**
 * Marks every [data-reveal] element with data-in once a little of it is in view, so its entrance
 * in site.css plays as it scrolls in. Mounted once in the layout; it looks again after every route
 * change. Elements already in view as a page opens come in at once, staggered by their own
 * --open-delay if they have one, else by --reveal-delay.
 *
 * Going back or forward shows the page at once, as it was left: every block is marked in while
 * <html data-reveal-still> holds the entrances off, and only then is that taken away. The layout
 * sets it when the browser loads the whole page again, this component when Next draws the page.
 *
 * It also marks <html data-reveal-ready>, which stands down site.css's fallback: without it, every
 * block comes in by itself 1.5s after load, so content never depends on this script.
 */
export function RevealObserver() {
  const pathname = usePathname();
  /** The page on screen, which the address bar has already left when popstate fires. */
  const shown = useRef(pathname);

  useEffect(() => {
    // Captured, so it runs before Next's own listener: after that one React can draw the page
    // straight away. Going back to a hash on the same page draws nothing new, so it isn't marked.
    const onPopState = () => document.documentElement.toggleAttribute(STILL, window.location.pathname !== shown.current);
    window.addEventListener("popstate", onPopState, { capture: true });
    return () => window.removeEventListener("popstate", onPopState, { capture: true });
  }, []);

  useEffect(() => {
    shown.current = pathname;

    // The first callback holds every block it was given, so those in view then are the page's
    // opening and come in in its order (--open-delay). Later ones are scrolling.
    let opening = true;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const openDelay = opening && getComputedStyle(entry.target).getPropertyValue("--open-delay");
          if (openDelay) (entry.target as HTMLElement).style.setProperty("--reveal-delay", openDelay);
          markIn(entry.target);
          observer.unobserve(entry.target);
        }
        opening = false;
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const frame = requestAnimationFrame(() => {
      // Starting after site.css's 1.5s fallback has already shown everything: keep it shown
      // rather than hide it again to replay the entrance.
      if (!document.documentElement.hasAttribute("data-reveal-ready") && performance.now() > REVEAL_FALLBACK_MS) {
        document.querySelectorAll(REVEALS).forEach(markIn);
      }
      // Gone back to: mark everything in before the attribute goes, in this one frame, so nothing
      // hides or moves in between.
      if (document.documentElement.hasAttribute(STILL)) {
        document.querySelectorAll(REVEALS).forEach(markIn);
        document.documentElement.removeAttribute(STILL);
      }
      document.documentElement.setAttribute("data-reveal-ready", "");
      document.querySelectorAll(`${REVEALS}:not([data-in])`).forEach((element) => observer.observe(element));
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
