/*
 * Stands in for Kit (lib/newsletter.ts) while the browser tests run, so signing up can be tested
 * without a key and without adding anyone to the real list. Loaded into the test server only
 * (playwright.config.ts). An address starting with "broken" fails, as Kit does on a bad day.
 */
const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input);
  if (!url.startsWith("https://api.kit.com/")) return real(input, init);
  await new Promise((resolve) => setTimeout(resolve, 400));
  return new Response("{}", { status: String(init?.body).includes('"broken') ? 500 : 201 });
};
