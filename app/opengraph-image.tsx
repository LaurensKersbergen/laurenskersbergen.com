import { ogContentType, ogImage, ogSize } from "@/lib/og";

export const alt = "Laurens Kersbergen, AI product manager in Amsterdam";
export const size = ogSize;
export const contentType = ogContentType;

/** The site's link preview, for every page without one of its own. */
export default function Image() {
  return ogImage({
    title: "Laurens Kersbergen",
    subtitle: "AI product manager in Amsterdam. Core product and AI at Miro, after years in growth from my own shop to KPN.",
  });
}
