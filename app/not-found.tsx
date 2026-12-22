import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/breadcrumb";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/** Any address that isn't a page: answered with a 404 and a way back in. */
export default function NotFound() {
  return (
    <div className="page-column">
      <Breadcrumb trail={[{ label: "Page not found" }]} />
      <h1 className="display-xl mb-[42px] max-[62rem]:mb-[45px] max-md:mb-6">Page not found</h1>
      <p className="mb-8 text-(--muted)">This page doesn&apos;t exist, or it moved.</p>
      <nav aria-label="Where to go instead" className="flex flex-wrap items-center gap-2">
        <Link href="/" className="pill pill--strong">
          Back to the homepage
        </Link>
        <Link href="/projects" className="pill">
          Projects
        </Link>
        <Link href="/about" className="pill">
          About
        </Link>
      </nav>
    </div>
  );
}
