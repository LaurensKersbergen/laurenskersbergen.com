/*
 * The site's one database: Redis on Upstash, added to the Vercel project from its Marketplace,
 * which sets its address and key. Spoken to over its REST API, so no client library is needed.
 */

/* The names Vercel gives the database's address and key: plain, or with the prefix it was
   connected under (STORAGE_HEALTH_METRICS), or Upstash's own. */
export function upstash() {
  const env = process.env;
  const url = env.STORAGE_HEALTH_METRICS_KV_REST_API_URL ?? env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.STORAGE_HEALTH_METRICS_KV_REST_API_TOKEN ?? env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : undefined;
}

export async function command(args: (string | number)[]) {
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
