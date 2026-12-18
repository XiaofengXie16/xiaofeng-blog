// Runs inside the compiled binary, without a network listener or source files.
import { strict as assert } from "node:assert";

export async function verify(
  handle: (req: Request) => Promise<Response>,
  files: Map<string, string>,
) {
  const get = (path: string, init?: RequestInit) =>
    handle(new Request("http://localhost" + path, init));
  for (const [path, file] of files) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.deepEqual(await response.bytes(), await Bun.file(file).bytes(), path);
    if (path.endsWith(".js")) {
      assert.match(response.headers.get("content-type") ?? "", /javascript/, path);
      assert.doesNotMatch(await Bun.file(file).text(), /GROQ_API_KEY|process\.env\./, path);
    }
    if (path.endsWith(".css")) {
      for (const [, url] of (await Bun.file(file).text()).matchAll(/url\((\/assets\/[^)]+)\)/g))
        assert(files.has(url!), url);
    }
    if (path.endsWith("/index.html")) {
      const url = path.slice(0, -"index.html".length);
      const html = await (await get(url)).text();
      assert.equal(html, await Bun.file(file).text(), url);
      assert.match(html, /<title>.+<\/title>/);
      for (const [, src] of html.matchAll(/(?:src|href)="(\/(?:assets|images)\/[^"]+)"/g))
        assert(files.has(src!), src);
    }
  }
  assert.match(await (await get("/rss.xml")).text(), /<rss\b/);
  assert.match(await (await get("/sitemap.xml")).text(), /<urlset\b/);
  assert.match(await (await get("/robots.txt")).text(), /Sitemap:/);
  assert.equal((await get("/blog/no-such-article")).status, 404);
  assert.equal((await get("/not-a-page")).status, 404);
  assert.equal((await get("/api/ask")).status, 405);
  assert.equal(
    (
      await get("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
    ).status,
    400,
  );
  console.log(`Verified ${files.size} embedded files, page routes, feeds, 404s and API validation`);
}
