import { socials } from "@/lib/site";

/**
 * The foot of every page but the homepage: where else to find Laurens, as one quiet line of links,
 * the same row the homepage keeps under his name. Every profile his structured data names
 * (lib/seo.ts) stays visible here.
 */
export function SiteFooter() {
  return (
    <footer className="shell" data-reveal>
      <nav aria-label="Elsewhere" className="site-footer">
        {socials.map((social) => (
          <a key={social.label} href={social.href} {...(social.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
            {social.label}
          </a>
        ))}
      </nav>
    </footer>
  );
}
