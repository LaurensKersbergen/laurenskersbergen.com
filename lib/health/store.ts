import { promises as fs } from "fs";
import path from "path";
import type { Fields } from "./parse";

/*
 * Where the health fields live: one Redis hash on Upstash (added to the Vercel project from its
 * Marketplace, which sets its URL and token), spoken to over its REST API, so
 * no client library is needed. Without those, in development, a JSON file in .data/ (gitignored)
 * stands in. In production without them there is nowhere to keep anything, and saving says so.
 */

const KEY = "health";
/** Pages that read the hash are cached under this tag; saving clears it so they redraw. */
export const HEALTH_TAG = "health";
/** Days kept: a year on the charts, and a month before it for the first baselines. */
const KEEP_DAYS = 400;
const FILE = path.join(process.cwd(), ".data", "health.json");

/* The names Vercel gives the database's address and key: plain, or with the prefix it was
   connected under (STORAGE_HEALTH_METRICS), or Upstash's own. */
function upstash() {
  const env = process.env;
  const url = env.STORAGE_HEALTH_METRICS_KV_REST_API_URL ?? env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.STORAGE_HEALTH_METRICS_KV_REST_API_TOKEN ?? env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : undefined;
}

const localFile = () => process.env.NODE_ENV === "development";

export const hasStore = () => Boolean(upstash()) || localFile();

async function command(args: (string | number)[]) {
  const redis = upstash()!;
  const response = await fetch(redis.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${redis.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  const body = (await response.json()) as { result?: unknown; error?: string };
  if (!response.ok || body.error) throw new Error(`Upstash ${args[0]} failed: ${body.error ?? response.status}`);
  return body.result;
}

async function readFile(): Promise<Fields> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as Fields;
  } catch {
    return {};
  }
}

/** Every saved field. `fresh` skips the page cache, for saving. */
export async function readFields({ fresh = false } = {}): Promise<Fields> {
  const redis = upstash();
  if (redis) {
    const response = await fetch(`${redis.url}/hgetall/${KEY}`, {
      headers: { Authorization: `Bearer ${redis.token}` },
      ...(fresh ? { cache: "no-store" as const } : { cache: "force-cache" as const, next: { tags: [HEALTH_TAG] } }),
    });
    if (!response.ok) throw new Error(`Upstash HGETALL failed: ${response.status}`);
    const { result } = (await response.json()) as { result: string[] | null };
    const fields: Fields = {};
    for (let i = 0; result && i < result.length; i += 2) fields[result[i]] = result[i + 1];
    return fields;
  }
  return localFile() ? readFile() : {};
}

/** Saves the fields, overwriting the same keys, then drops days older than the window. */
export async function saveFields(fields: Fields) {
  const entries = Object.entries(fields);
  if (!entries.length) return;
  const newest = entries.reduce((latest, [key]) => (key.slice(0, 10) > latest ? key.slice(0, 10) : latest), "");

  if (upstash()) {
    for (let i = 0; i < entries.length; i += 500) await command(["HSET", KEY, ...entries.slice(i, i + 500).flat()]);
    const keys = (await command(["HKEYS", KEY])) as string[];
    const latest = keys.reduce((max, key) => (key.slice(0, 10) > max ? key.slice(0, 10) : max), newest);
    const stale = keys.filter((key) => key.slice(0, 10) < cutoff(latest));
    for (let i = 0; i < stale.length; i += 500) await command(["HDEL", KEY, ...stale.slice(i, i + 500)]);
    return;
  }
  if (!localFile()) throw new Error("No store: add Upstash to the Vercel project");

  const saved = { ...(await readFile()), ...fields };
  const latest = Object.keys(saved).reduce((max, key) => (key.slice(0, 10) > max ? key.slice(0, 10) : max), "");
  for (const key of Object.keys(saved)) if (key.slice(0, 10) < cutoff(latest)) delete saved[key];
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(saved, null, 1));
}

const cutoff = (latest: string) => new Date(Date.parse(`${latest}T00:00:00Z`) - KEEP_DAYS * 86400000).toISOString().slice(0, 10);
