import type { ReactNode } from "react";
import { Kbd } from "@/components/kbd";
import { bookingUrl } from "@/lib/site";

/** Where the button goes: Laurens's booking page on Cirrux. */
export const bookingHref = bookingUrl;

/**
 * "work with me": opens Laurens's Cirrux booking page in a new tab, so the site stays open behind
 * it. Cirrux doesn't allow its pages to be framed (frame-ancestors 'none'), so there's no popup over
 * the page. It takes its look from where it sits: the header pill, or a row of the menu (which
 * passes its own class and label). With a `shortcut` (W), the key presses it
 * (components/keyboard-shortcuts.tsx) and a hint shows it.
 */
export function BookCall({ className, children = "work with me", shortcut }: { className?: string; children?: ReactNode; shortcut?: string }) {
  const keys = shortcut ? { "data-shortcut": shortcut, "aria-keyshortcuts": shortcut.toUpperCase() } : {};

  return (
    <a href={bookingHref} target="_blank" rel="noopener" className={className} {...keys}>
      {children}
      {shortcut ? <Kbd>{shortcut}</Kbd> : null}
    </a>
  );
}
