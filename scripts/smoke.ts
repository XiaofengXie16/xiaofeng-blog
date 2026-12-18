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
  console.log(`Verified ${pages.length} pages, favicon and RSS from the standalone binary`);
} finally {
  server.kill();
  await server.exited;
  await rm(dir, { recursive: true, force: true });
}
