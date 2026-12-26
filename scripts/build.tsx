import { cp, rm } from "node:fs/promises";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { resolve, basename, join } from "node:path";
import { renderToString, renderToStaticMarkup } from "react-dom/server";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { App, type PageData } from "../src/app";
import { head as home } from "../src/routes/index";
import { head as blog } from "../src/routes/blog/index";
import { head as tools } from "../src/routes/tool";
import { head as reading } from "../src/routes/reading-list.index";
import { articleHead } from "../src/routes/blog/$slug";
import { getAllBlogPosts, getAllBlogPostSummaries } from "../src/utils/blogData";
import { SITE_URL, SITE_TITLE, pageMeta } from "../src/constants/site";
import { feedFiles } from "../src/server/feeds";
import { collectSiteData } from "../src/server/siteData";
import { ICON_SIZE, ICON_SOURCE_MAX, IMAGE_DIR, imageFileName } from "../src/assets/images";

const output = ".output/public";

async function bundle() {
  const base = resolve("src");
  const compiler = await compile(await Bun.file("src/tailwind.css").text(), {
    base,
    shouldRewriteUrls: true,
    onDependency() {},
  });
  const scanner = new Scanner({ sources: [{ base, pattern: "**/*.{ts,tsx}", negated: false }] });
  const css = compiler.build(scanner.scan());
  const fonts = new Map<string, string>();
  for (const [, url] of css.matchAll(/url\(([^)]+\.woff2)\)/g)) {
    if (!url) continue;
    const source = Bun.file(resolve(".output", url));
    const name = basename(url, ".woff2");
    const href = "/assets/" + name + "-" + Bun.hash(await source.bytes()).toString(16) + ".woff2";
    await Bun.write(output + href, source);
    fonts.set(name, href);
  }
  await Bun.write(
    ".output/style.css",
    css.replace(
      /url\(([^)]+\.woff2)\)/g,
      (_, url: string) => "url(" + fonts.get(basename(url, ".woff2")) + ")",
    ),
  );
  const result = await Bun.build({
    entrypoints: ["src/client.ts", ".output/style.css"],
    outdir: output + "/assets",
    target: "browser",
    external: ["*.woff2"],
    splitting: true,
    minify: true,
    naming: {
      entry: "[name]-[hash].[ext]",
      asset: "[name]-[hash].[ext]",
      chunk: "chunk-[hash].[ext]",
    },
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      "process.env.PUBLIC_SITE_URL": JSON.stringify(SITE_URL),
      "process.env.VITE_SITE_URL": "undefined",
    },
    reactCompiler: true,
  });
  function asset(prefix: string) {
    const file = result.outputs.find((o) => basename(o.path).startsWith(prefix + "-"));
    if (!file) throw new Error("Missing asset: " + prefix);
    return "/assets/" + basename(file.path);
  }
  return {
    js: asset("client"),
    css: asset("style"),
    fonts: ["instrument-sans-latin-wght-normal", "caveat-latin-wght-normal"].map((name) =>
      fonts.get(name)!,
    ),
  };
}

/**
 * Writes each image under its content-hashed name (see src/assets/images.ts):
 * SVGs as they are, rasters as WebP, with icons scaled down to 64px.
 */
async function processImages() {
  Bun.Image.backend = "bun"; // Same bytes on macOS and Linux.
  for (const file of new Bun.Glob("*.{svg,png,jpg,jpeg}").scanSync(IMAGE_DIR)) {
    const source = await Bun.file(join(IMAGE_DIR, file)).bytes();
    const target = `${output}/images/${imageFileName(file, source)}`;
    if (file.endsWith(".svg")) {
      await Bun.write(target, source);
      continue;
    }
    const image = new Bun.Image(source);
    const { width, height } = await image.metadata();
    if (Math.max(width, height) <= ICON_SOURCE_MAX)
      image.resize(ICON_SIZE, ICON_SIZE, { fit: "inside", withoutEnlargement: true });
    await Bun.write(target, await image.webp({ quality: 82 }).bytes());
  }
}

export async function buildSite() {
  await rm(output, { recursive: true, force: true });
  await cp("public", output, { recursive: true });
  await processImages();
  const assets = await bundle();
  async function render(
    page: PageData,
    head: ReturnType<typeof pageMeta> & { scripts?: { type: string; children: string }[] },
  ) {
    const metadata = renderToStaticMarkup(
      <>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {head.meta.map((m, i) =>
          "title" in m ? <title key={i}>{m.title}</title> : <meta key={i} {...m} />,
        )}
        {head.links.map((link) => (
          <link key={link.href} {...link} />
        ))}
        <link rel="alternate" type="application/rss+xml" title={SITE_TITLE} href="/rss.xml" />
        {assets.fonts.map((href) => (
          <link
            key={href}
            rel="preload"
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
            href={href}
          />
        ))}
        <link rel="stylesheet" href={assets.css} />
        {head.scripts?.map((s) => (
          <script key={s.type} type={s.type} dangerouslySetInnerHTML={{ __html: s.children }} />
        ))}
      </>,
    );
    const html = renderToString(<App page={page} />);
    const path =
      page.path === "/404" || page.path === "/missing-post"
        ? page.path + ".html"
        : (page.path === "/" ? "" : page.path) + "/index.html";
    await Bun.write(
      output + path,
      `<!doctype html><html lang="en"><head>${metadata}</head><body><div id="app">${html}</div><script type="module" src="${assets.js}"></script></body></html>`,
    );
  }
  const posts = getAllBlogPostSummaries();
  await render({ path: "/", posts: posts.slice(0, 2) }, home);
  await render({ path: "/blog", posts }, blog);
  await render({ path: "/tool" }, tools);
  await render({ path: "/reading-list" }, reading);
  for (const post of getAllBlogPosts()) {
    if (!/^[\w-][\w.-]*$/.test(post.slug)) throw new Error("Invalid slug: " + post.slug);
    await render({ path: `/blog/${post.slug}`, post }, articleHead(post));
  }
  for (const path of ["/404", "/missing-post"] as const)
    await render(
      { path },
      pageMeta({ title: "Page not found", description: "Page not found", path }),
    );
  for (const [path, body] of Object.entries(feedFiles(SITE_URL, posts)))
    await Bun.write(output + path, body);
  // Lets the server regenerate the feeds for a runtime SITE_URL and describe
  // the site to the AI assistant, without Markdown or the site constants.
  await Bun.write(".output/site-data.json", JSON.stringify(collectSiteData()));
  return Array.from(new Bun.Glob("**/*").scanSync(output)).sort();
}

// Text files worth sending compressed. Images and fonts are already compressed.
const COMPRESSIBLE = /\.(?:html|js|css|svg|xml|txt|json|ico)$/;

/**
 * Writes brotli and gzip copies of each text file to .output/compressed,
 * keeping a copy only when it is meaningfully smaller than the original.
 */
export async function compressSite(files: string[]) {
  await rm(".output/compressed", { recursive: true, force: true });
  const encoded: [string, { br?: string; gzip?: string }][] = [];
  for (const file of files.filter((f) => COMPRESSIBLE.test(f))) {
    const source = await Bun.file(output + "/" + file).bytes();
    const copies: { br?: string; gzip?: string } = {};
    const br = brotliCompressSync(source, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: 11,
        [constants.BROTLI_PARAM_SIZE_HINT]: source.length,
      },
    });
    const gzip = gzipSync(source, { level: 9 });
    for (const [name, bytes] of [
      ["br", br],
      ["gzip", gzip],
    ] as const) {
      if (bytes.length > source.length * 0.9) continue;
      const path = `.output/compressed/${file}.${name === "br" ? "br" : "gz"}`;
      await Bun.write(path, bytes);
      copies[name] = path;
    }
    if (copies.br || copies.gzip) encoded.push([file, copies]);
  }
  return encoded;
}

if (import.meta.main) {
  const files = await buildSite();
  const encoded = await compressSite(files);
  // Static file imports let Bun embed the entire public tree in the executable.
  const imports: string[] = [];
  const embed = (path: string) =>
    `f${imports.push(`import f${imports.length} from ${JSON.stringify(path)} with {type:"file"};`) - 1}`;
  const entries = files.map(
    (file) => `[${JSON.stringify("/" + file)},${embed("./public/" + file)}]`,
  );
  const encodings = encoded.map(([file, copies]) => {
    const fields = Object.entries(copies).map(
      ([name, path]) => `${name}:${embed("." + path.slice(".output".length))}`,
    );
    return `[${JSON.stringify("/" + file)},{${fields.join(",")}}]`;
  });
  await Bun.write(
    ".output/entry.ts",
    `import {start,loadSite} from "../src/server/http";\nimport {verify} from "../scripts/verify";\n${imports.join("\n")}\nconst files=new Map([${entries.join(",")}]);\nconst encodings=new Map<string,{br?:string;gzip?:string}>([${encodings.join(",")}]);\nimport siteData from "./site-data.json";\nconst site=await loadSite(files,encodings,siteData);\nif (process.argv[2]==="--verify") await verify(site.handle,files,encodings); else start(site);`,
  );
}
