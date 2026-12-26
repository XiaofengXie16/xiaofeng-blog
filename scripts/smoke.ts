import { strict as assert } from "node:assert";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Run the binary alone, as in the production image.
const dir = await mkdtemp(join(tmpdir(), "blog-"));
const port = 32000 + Math.floor(Math.random() * 20000);
const origin = `http://127.0.0.1:${port}`;
const executable = join(dir, "blog");
await copyFile(".output/blog", executable);
const check = Bun.spawnSync([executable, "--verify"], {
  cwd: dir,
  stdout: "inherit",
  stderr: "inherit",
});
assert.equal(check.exitCode, 0, "Embedded asset verification failed");
const server = Bun.spawn([executable], {
  cwd: dir,
  env: { NODE_ENV: "production", PORT: String(port), HOST: "127.0.0.1" },
  stdout: "inherit",
  stderr: "inherit",
});

async function request(path: string) {
  const response = await fetch(origin + path, { signal: AbortSignal.timeout(5000) });
  assert.equal(response.status, 200, path);
  return response;
}

try {
  for (let i = 0; i < 100; i++) {
    assert.equal(server.exitCode, null, "Server exited during startup");
    if (
      await fetch(origin, { method: "HEAD", signal: AbortSignal.timeout(1000) }).catch(() => null)
    )
      break;
    await Bun.sleep(50);
  }
  const pages = Array.from(new Bun.Glob("**/index.html").scanSync(".output/public"));
  for (const page of [
    "index.html",
    "blog/index.html",
    "reading-list/index.html",
    "tool/index.html",
  ]) {
    assert(pages.includes(page), `Missing prerendered ${page}`);
  }
  assert.equal(
    pages.filter((p) => p.startsWith("blog/") && p !== "blog/index.html").length,
    Array.from(new Bun.Glob("*.md").scanSync("src/blogs")).length,
  );
  for (const page of pages) {
    const path = "/" + page.replace(/\/?index\.html$/, "");
    const body = await (await request(path)).text();
    assert(
      body === (await Bun.file(".output/public/" + page).text()),
      `Unexpected HTML at ${path}`,
    );
  }
  const icon = await (await request("/favicon.ico")).bytes();
  assert.deepEqual(icon, await Bun.file("public/favicon.ico").bytes());
  assert.match(await (await request("/rss.xml")).text(), /<rss\b/);

  // Bun.serve routes: compressed pages, native ETags for images, method guards.
  const raw = (path: string, init: RequestInit = {}) =>
    fetch(origin + path, { ...init, decompress: false, signal: AbortSignal.timeout(5000) });
  for (const path of ["/", "/blog", "/blog/"]) {
    const page = await raw(path, { headers: { "Accept-Encoding": "br, gzip" } });
    assert.equal(page.status, 200, path);
    assert.equal(page.headers.get("content-encoding"), "br", path);
    const etag = page.headers.get("etag")!;
    const again = await raw(path, { headers: { "Accept-Encoding": "br", "If-None-Match": etag } });
    assert.equal(again.status, 304, path);
  }
  const image = await raw("/og-image.png");
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-encoding"), null);
  const imageTag = image.headers.get("etag");
  assert(imageTag, "Static image route has no ETag");
  assert.equal(
    (await raw("/og-image.png", { headers: { "If-None-Match": imageTag } })).status,
    304,
  );
  assert.equal((await raw("/og-image.png", { method: "HEAD" })).status, 200);
  assert.equal((await raw("/", { method: "POST" })).status, 405);
  assert.equal((await raw("/og-image.png", { method: "DELETE" })).status, 405);
  assert.equal((await raw("/no-such-page")).status, 404);
  const rss = await request("/rss.xml");
  assert.equal(rss.headers.get("content-type"), "application/rss+xml; charset=utf-8");
  assert.match(await rss.text(), /<link>https:\/\/www\.xiaofengxie\.dev\/blog\//);

  // A runtime SITE_URL rewrites the prerendered feeds' origin.
  const overridePort = 12000 + Math.floor(Math.random() * 18000);
  const override = Bun.spawn([executable], {
    cwd: dir,
    env: { PORT: String(overridePort), HOST: "127.0.0.1", SITE_URL: "https://example.test/" },
    stdout: "ignore",
    stderr: "inherit",
  });
  try {
    let feeds = "";
    for (let i = 0; i < 100 && !feeds; i++) {
      const res = await fetch(`http://127.0.0.1:${overridePort}/robots.txt`).catch(() => null);
      feeds = res?.ok ? await res.text() : "";
      if (!feeds) await Bun.sleep(50);
    }
    assert.match(feeds, /Sitemap: https:\/\/example\.test\/sitemap\.xml/);
    const sitemap = await (await fetch(`http://127.0.0.1:${overridePort}/sitemap.xml`)).text();
    assert.match(sitemap, /<loc>https:\/\/example\.test\/blog\//);
  } finally {
    override.kill();
    await override.exited;
  }
  console.log(
    `Verified ${pages.length} pages, favicon, RSS, compression, ETags, routes and feeds from the standalone binary`,
  );
} finally {
  server.kill();
  await server.exited;
  await rm(dir, { recursive: true, force: true });
}
