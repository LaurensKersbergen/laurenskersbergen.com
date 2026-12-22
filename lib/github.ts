import { socials } from "@/lib/site";

/** Laurens's GitHub profile, from the footer's links, and the name in its address. */
export const githubUrl = socials.find((social) => social.href.includes("github.com"))!.href;
export const githubUser = githubUrl.split("/").pop()!;

export interface Day {
  /** YYYY-MM-DD. */
  date: string;
  count: number;
  /** 0 (nothing) to 4 (most), as GitHub shades its squares. */
  level: number;
}

/**
 * The last year of contributions, a day at a time, read from the calendar GitHub shows on a public
 * profile (no key needed), and kept for six hours. Null when GitHub can't be reached or the page
 * has changed shape, so the tile simply isn't shown.
 */
export async function getContributions(): Promise<{ days: Day[]; total: number } | null> {
  try {
    const response = await fetch(`https://github.com/users/${githubUser}/contributions`, { next: { revalidate: 21600 } });
    if (!response.ok) return null;
    const html = await response.text();

    const counts = new Map<string, number>();
    for (const [, id, count] of html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>(\d+|No) contribution/g)) {
      counts.set(id, count === "No" ? 0 : Number(count));
    }
    const days: Day[] = [];
    for (const [, date, id, level] of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})" id="(contribution-day-component-[\d-]+)" data-level="(\d)"/g)) {
      days.push({ date, level: Number(level), count: counts.get(id) ?? 0 });
    }
    if (days.length < 300) return null;
    days.sort((a, b) => a.date.localeCompare(b.date));
    return { days, total: days.reduce((sum, day) => sum + day.count, 0) };
  } catch {
    return null;
  }
}
