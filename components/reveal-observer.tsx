"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** When site.css shows every block anyway, in case this never runs. */
const REVEAL_FALLBACK_MS = 1500;

/** Blocks that reveal, leaving out the kit's own data-reveal inside Stageshow scenes. */
const REVEALS = "[data-reveal]:not(.ss-stage [data-reveal])";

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
 * change. Elements already in view on load come in at once, staggered by their own --reveal-delay.
 *
 * It also marks <html data-reveal-ready>, which stands down site.css's fallback: without it, every
 * block comes in by itself 1.5s after load, so content never depends on this script.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          markIn(entry.target);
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
      document.querySelectorAll(`${REVEALS}:not([data-in])`).forEach((element) => observer.observe(element));
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
