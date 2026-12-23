import type { Metadata } from "next";
import { Breadcrumb } from "@/components/breadcrumb";
import { pageMetadata } from "@/lib/seo";
import { email } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description: "What this site keeps about its visitors and newsletter readers, where it goes, and how Laurens Kersbergen uses his own health data here.",
  path: "/privacy",
  /* Linked from every page's foot, for whoever looks for it; not a page to find him by in search. */
  index: false,
});

/*
 * Every line here describes what the code does, so a change to one is a change to the other:
 * statistics (lib/analytics.ts), the newsletter (lib/newsletter.ts, Kit), health (lib/health,
 * kept for KEEP_DAYS in store.ts). Google reads this page too: its policy asks an app that uses
 * Google Health to say what it reads, why, where it's kept and who sees it.
 */
export default function PrivacyPage() {
  return (
    <article className="page-top shell ends-on-text">
      <Breadcrumb trail={[{ label: "Privacy" }]} />
      <div className="project-header" data-reveal>
        <h1 className="display-xl">Privacy</h1>
        <p className="intro-text">
          This is my personal site. I&apos;m Laurens Kersbergen, in Amsterdam, and I&apos;m responsible for the data it uses. It sets no cookies, shows no ads, and I don&apos;t sell data to anyone.
        </p>
      </div>

      <div data-reveal>
        <section className="topic">
          <h2 className="text-section">Visitor statistics</h2>
          <div className="prose">
            <p>
              I count visits with PostHog: which pages are read, what gets clicked, which site someone came from, and the kind of browser and device. To count visitors without cookies, PostHog turns details such as your IP address into a code that changes every day. The IP address itself isn&apos;t kept with the statistics. They are stored in Germany, for about a year.
            </p>
            {/* Plain links, not Next's: the switch is read when a page loads (lib/analytics.ts). */}
            {/* eslint-disable @next/next/no-html-link-for-pages */}
            <p>
              Rather not be counted? <a href="/?analytics=off">Open the homepage with statistics off</a>, and this browser stays uncounted until you <a href="/?analytics=on">turn them back on</a>.
            </p>
            {/* eslint-enable @next/next/no-html-link-for-pages */}
          </div>
        </section>

        <section className="topic">
          <h2 className="text-section">Newsletter</h2>
          <div className="prose">
            <p>
              If you sign up, your email address goes to Kit, the service that sends the newsletter from the United States. I only use it to send you the newsletter, and only after you confirm with the link in the first email. Kit can show me whether an email was opened or a link in it was clicked. Every email has a link to unsubscribe. To stop misuse of the form, a scrambled version of your IP address is kept for an hour.
            </p>
          </div>
        </section>

        <section className="topic">
          <h2 className="text-section">Email and calls</h2>
          <div className="prose">
            <p>
              If you email me or book a call, I use what you send to answer you and to have that call. Bookings go through Cirrux, my calendar.
            </p>
          </div>
        </section>

        <section className="topic">
          <h2 className="text-section">My own health data</h2>
          <div className="prose">
            <p>
              The health data this site uses is mine, and only mine. It reads my workouts, sleep and heart rate from Apple Health, and my heart rate through the day and heart rate variability from Google Health. Visitors can&apos;t connect an account or add health data here.
            </p>
            <p>
              From Google Health, the site asks for read-only access to health metrics and measurements. It uses that to show my heart rate variability, recovery and daily strain on this site, where anyone can see them, and to copy my own heart rate variability to Apple Health on my phone. The readings are kept in the site&apos;s database for about 13 months. They aren&apos;t used for ads, sold, or passed on for any other purpose. The use of information received from Google APIs follows the{" "}
              <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements.
            </p>
          </div>
        </section>

        <section className="topic">
          <h2 className="text-section">Who helps run the site</h2>
          <div className="prose">
            <p>
              Vercel hosts the site and handles your IP address to deliver the pages and keep them safe. Upstash runs its database. Together with PostHog, Kit and Cirrux, these are the services that handle data about visitors. Kit is certified under the EU-U.S. Data Privacy Framework.
            </p>
          </div>
        </section>

        <section className="topic">
          <h2 className="text-section">Your rights</h2>
          <div className="prose">
            <p>
              For the newsletter I rely on your permission, which you can take back at any time. For statistics and security I rely on my interest in knowing what gets read and keeping the site working. You can ask me to see, correct, move or delete what I have about you, or object to how I use it. Email <a href={`mailto:${email}`}>{email}</a> and I&apos;ll sort it out. You can also complain to the Dutch data protection authority, the{" "}
              <a href="https://www.autoriteitpersoonsgegevens.nl" target="_blank" rel="noopener noreferrer">
                Autoriteit Persoonsgegevens
              </a>
              .
            </p>
            <p>Last changed on 22 December 2026.</p>
          </div>
        </section>
      </div>
    </article>
  );
}
