/*
 * The two small pages of connecting Google Health (app/api/health/google). They are for one person,
 * once, so they are plain HTML outside the site's design and out of search.
 */

const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export function connectPage({ message, form = false, status = 200 }: { message: string; form?: boolean; status?: number }) {
  const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Connect Google Health</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 28rem; margin: 15vh auto 0; padding: 0 1.25rem; }
  h1 { font-size: 1.25rem; font-weight: 600; }
  label { display: block; margin-bottom: .5rem; }
  input, button { font: inherit; box-sizing: border-box; width: 100%; min-height: 2.75rem; padding: 0 .75rem; border-radius: .5rem; border: 1px solid GrayText; }
  button { margin-top: .75rem; background: CanvasText; color: Canvas; border: 0; }
</style>
<h1>Connect Google Health</h1>
<p${status >= 400 ? ' role="alert"' : ""}>${escape(message)}</p>
${form ? `<form method="post"><label for="token">Health token</label><input id="token" name="token" type="password" autocomplete="off" required><button>Continue to Google</button></form>` : ""}
</html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" },
  });
}
