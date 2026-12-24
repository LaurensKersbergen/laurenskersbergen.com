import type { ReactNode } from "react";
import { bookingUrl } from "@/lib/site";

/** Where the button goes: Laurens's booking page on Cirrux. */
export const bookingHref = bookingUrl;

/**
 * "work with me": opens Laurens's Cirrux booking page in a new tab, so the site stays open behind
 * it. Cirrux doesn't allow its pages to be framed (frame-ancestors 'none'), so there's no popup over
 * the page. It takes its look, and its label, from where it sits.
 */
export function BookCall({ className, children = "work with me" }: { className?: string; children?: ReactNode }) {
  return (
    <a href={bookingHref} target="_blank" rel="noopener" className={className}>
      {children}
    </a>
  );
}
