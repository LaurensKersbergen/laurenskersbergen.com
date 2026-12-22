import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { BookCall } from "@/components/book-call";
import { CopyEmail } from "@/components/copy-email";
import { SubscribeCard } from "@/components/subscribe";
import { JsonLd } from "@/components/json-ld";
import { aboutContact, aboutLead, aboutProse } from "@/lib/profile";
import { aboutGraph, pageMetadata } from "@/lib/seo";
import { timeline } from "@/lib/timeline";
import { Breadcrumb } from "@/components/breadcrumb";

const description =
  "About Laurens Kersbergen: product manager on AI and core product at Miro, and an internet entrepreneur who founded a web agency and builds products on his own.";

export const metadata: Metadata = pageMetadata({ title: "About", description, path: "/about" });

/* The jobs, newest first, from the homepage's timeline (lib/timeline.ts). The side projects have
   their own page. */
const work = timeline.filter((entry) => entry.name !== "Side projects");

const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

/**
 * The title and portrait on the left, the words on the right, starting level with the portrait:
 * the words open a size up with the second sentence quieter, as the homepage's intro does, then
 * the work as rows, then one way in. No section labels:
 * each part reads for what it is. On wide screens the title and portrait stay in view together
 * while the words scroll past them; below 992px it all stacks. The words live in lib/profile.ts,
 * which /about.md and the structured data read too.
 */
export default function AboutPage() {
  return (
    <article className="page-top">
      <JsonLd data={aboutGraph(description)} />
      <div className="shell">
        <Breadcrumb trail={[{ label: "About" }]} />
      </div>
      <div className="shell about">
        <div className="about__aside" data-reveal>
          <h1 className="display-xl about__title">About me</h1>
          {/* The engraved portrait on its own paper, a square tile with the site's media corners. */}
          <Image
            src="/images/laurens-portrait.webp"
            alt="An engraved portrait of Laurens Kersbergen, smiling"
            width={1254}
            height={1254}
            priority
            sizes="(min-width: 62rem) 384px, min(70vw, 320px)"
            className="about-portrait"
          />
        </div>

        <div className="about__body">
          <p className="intro-text about__lead" data-reveal style={delay(120)}>
            {/* No-break spaces keep "a", "in" and "I" off the end of a line. */}
            {`${aboutLead.who} `}
            <span className="about__lead-muted">{aboutLead.now}</span>
          </p>

          <div className="about__prose" data-reveal style={delay(200)}>
            {/* No-break spaces keep "I", "itself" and the last word of each paragraph from hanging. */}
            {aboutProse.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>

          <section className="about__section" aria-labelledby="about-work" data-reveal>
            <h2 id="about-work" className="sr-only">
              Work
            </h2>
            <ul className="about-work">
              {work.map((entry) => (
                <li key={entry.name}>
                  <Link href={entry.href ?? "/projects"} className="about-work__row">
                    <span className="about-work__name">{entry.name}</span>
                    <span className="about-work__role">{entry.role}</span>
                    <span className="about-work__period">{entry.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* The address is the pill under it, so the sentence needs no link of its own. */}
          <section className="about__section" aria-label="Get in touch" data-reveal>
            <p className="about__contact">{aboutContact}</p>
            <div className="contact__actions">
              <BookCall className="pill pill--strong" />
              <CopyEmail />
            </div>
          </section>
        </div>
      </div>
      <div className="about__subscribe">
        <SubscribeCard />
      </div>
    </article>
  );
}
