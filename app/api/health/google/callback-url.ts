import { siteUrl } from "@/lib/site";

/** Where Google sends the visit back to. It has to be on the client's list in Google Cloud, to the letter. */
export const callbackUrl = (request: Request) =>
  `${process.env.VERCEL_ENV === "production" ? siteUrl : new URL(request.url).origin}/api/health/google/callback`;
