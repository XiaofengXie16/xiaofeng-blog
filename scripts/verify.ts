// Runs inside the compiled binary, without a network listener or source files.
import { strict as assert } from "node:assert";
import { brotliDecompressSync, gunzipSync } from "node:zlib";

export async function verify(
  handle: (req: Request) => Promise<Response>,
  files: Map<string, string>,
  encodings: Map<string, { br?: string; gzip?: string }> = new Map(),
) {
  const get = (path: string, init?: RequestInit) =>
    handle(new Request("http://localhost" + path, init));
  for (const [path, file] of files) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("content-encoding"), null, path);
    const original = await Bun.file(file).bytes();
    assert.deepEqual(await response.bytes(), original, path);
    const etag = response.headers.get("etag");
    assert(etag, path + " has no ETag");
    const revalidated = await get(path, { headers: { "If-None-Match": etag } });
    assert.equal(revalidated.status, 304, path);
    assert.equal((await revalidated.bytes()).length, 0, path);
    const copies = encodings.get(path) ?? {};
    const decoders = { br: brotliDecompressSync, gzip: gunzipSync } as const;
    for (const encoding of ["br", "gzip"] as const) {
      if (!copies[encoding]) continue;
      const encoded = await get(path, { headers: { "Accept-Encoding": encoding } });
      assert.equal(encoded.headers.get("content-encoding"), encoding, path);
      assert.equal(encoded.headers.get("vary"), "Accept-Encoding", path);
      assert.notEqual(encoded.headers.get("etag"), etag, path);
      assert.deepEqual(new Uint8Array(decoders[encoding](await encoded.bytes())), original, path);
    }
    if (path.endsWith(".js")) {
      assert.match(response.headers.get("content-type") ?? "", /javascript/, path);
      const code = await Bun.file(file).text();
      assert.doesNotMatch(code, /GROQ_API_KEY|process\.env\./, path);
      for (const [url] of code.matchAll(/\/images\/[\w.-]+/g)) assert(files.has(url), url);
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
  const missing = await get("/blog/no-such-article", {
    headers: { "Accept-Encoding": "gzip, br;q=0" },
  });
  assert.equal(missing.status, 404);
  if (encodings.has("/missing-post.html"))
    assert.equal(missing.headers.get("content-encoding"), "gzip");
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
  console.log(
    `Verified ${files.size} embedded files (${encodings.size} precompressed), ETags, page routes, feeds, 404s and API validation`,
  );
}
