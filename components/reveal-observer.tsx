"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

let firstRoute = true;

/** When site.css shows every block anyway, in case this never runs. */
const REVEAL_FALLBACK_MS = 1500;

/** Blocks that reveal, leaving out the kit's own data-reveal inside Stageshow scenes. */
const REVEALS = "[data-reveal]:not(.ss-stage [data-reveal])";

/**
 * What the observer watches for a block. A carousel card (data-reveal="x") is watched through its
 * row: it waits 40px to the side, so the next card, which only peeks in at the edge, would be
 * almost all past the track's clipped edge and never 8% in view. Its peek stayed empty until
 * someone swiped. The whole row comes in together instead, each card after its own delay.
 */
function watched(element: Element) {
  return element.getAttribute("data-reveal") === "x" && element.parentElement ? element.parentElement : element;
}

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
 * in site.css plays as it scrolls in (the timeline's bars grow the same way). Mounted once in the
 * layout; it looks again after every route change. Elements already in view on load come in at
 * once, staggered by their own --reveal-delay, and have settled by the time the intro's logos
 * arrive (1.4s in).
 *
 * After the first route change it also marks <html data-intro-seen>: the intro's logos fly in on
 * a full load, not again each time someone comes back to the homepage.
 *
 * It also marks <html data-reveal-ready>, which stands down site.css's fallback: without it, every
 * block comes in by itself 1.5s after load, so content never depends on this script.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (!firstRoute) document.documentElement.setAttribute("data-intro-seen", "");
    firstRoute = false;

    const waiting = new Map<Element, Element[]>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          waiting.get(entry.target)?.forEach(markIn);
          waiting.delete(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const frame = requestAnimationFrame(() => {
      // Starting after site.css's 1.5s fallback has already shown everything: keep it shown
      // rather than hide it again to replay the entrance.
      if (!document.documentElement.hasAttribute("data-reveal-ready") && performance.now() > REVEAL_FALLBACK_MS) {
        document.querySelectorAll(REVEALS).forEach(markIn);
      }
      document.documentElement.setAttribute("data-reveal-ready", "");
      document.querySelectorAll(`${REVEALS}:not([data-in])`).forEach((element) => {
        const target = watched(element);
        if (!waiting.has(target)) {
          waiting.set(target, []);
          observer.observe(target);
        }
        waiting.get(target)!.push(element);
      });
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
