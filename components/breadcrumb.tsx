import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";

export type Crumb = { label: string; href?: string };

/**
 * The top of every page but the home page, in place of the floating header: the grey portrait and
 * the name, linking home, then where you are, each step after a slash ("Projects / Miro"). Plain
 * text in the page column; it scrolls away with the page. Where it is, the header stays hidden
 * (site.css).
 */
export function Breadcrumb({ trail, home = "/" }: { trail: Crumb[]; home?: string }) {
  return (
    <nav aria-label="Breadcrumb" className="crumb">
      <Link href={home} className="crumb__home crumb__link">
        <Image src="/images/laurens-portrait.webp" alt="" width={48} height={48} className="crumb__avatar" />
        Laurens Kersbergen
      </Link>
      {trail.map((step, i) => {
        const last = i === trail.length - 1;
        return (
          <Fragment key={step.label}>
            <span className="crumb__slash" aria-hidden="true">
              /
            </span>
            {step.href && !last ? (
              <Link href={step.href} className="crumb__step crumb__link">
                {step.label}
              </Link>
            ) : (
              <span className="crumb__step" aria-current={last ? "page" : undefined}>
                {step.label}
              </span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
