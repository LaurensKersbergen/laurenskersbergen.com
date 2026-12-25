import Link from "next/link";
import { socials } from "@/lib/site";

/**
 * The foot of every page but the homepage: who Laurens is (the about page, which nothing else on
 * these pages links to) and where else to find him, as one quiet line of links, the same row the
 * homepage keeps under his name. Every profile his structured data names (lib/seo.ts) stays
 * visible here. On the about page itself its own link stays away (app/site.css).
 */
export function SiteFooter() {
  return (
    <footer className="shell" data-reveal>
      <nav aria-label="About and elsewhere" className="site-footer">
        <Link href="/about">About</Link>
        {socials.map((social) => (
          <a key={social.label} href={social.href} {...(social.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
            {social.label}
          </a>
        ))}
      </nav>
    </footer>
  );
}
