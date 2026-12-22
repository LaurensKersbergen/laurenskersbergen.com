import Link from "next/link";
import { socials } from "@/lib/site";

/**
 * The foot of every page: where else to find Laurens, as one quiet line of links, the same row
 * the new home page keeps under his name. Every profile his structured data names (lib/profile.ts)
 * stays visible here. The privacy page closes the line.
 */
export function SiteFooter() {
  return (
    <footer className="shell" data-reveal>
      <nav aria-label="Elsewhere and privacy" className="site-footer">
        {socials.map((social) => (
          <a key={social.label} href={social.href} {...(social.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
            {social.label}
          </a>
        ))}
        <Link href="/privacy">Privacy</Link>
      </nav>
    </footer>
  );
}
