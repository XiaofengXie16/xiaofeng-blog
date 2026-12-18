import { cp, rm } from "node:fs/promises";
import { resolve, basename } from "node:path";
import { renderToString, renderToStaticMarkup } from "react-dom/server";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { transform } from "oxc-transform-react";
import { App, type PageData } from "../src/app";
import { head as home } from "../src/routes/index";
import { head as blog } from "../src/routes/blog/index";
import { head as tools } from "../src/routes/tool";
import { head as reading } from "../src/routes/reading-list.index";
import { articleHead } from "../src/routes/blog/$slug";
import { getAllBlogPosts, getAllBlogPostSummaries } from "../src/utils/blogData";
import { SITE_URL, SITE_TITLE, pageMeta } from "../src/constants/site";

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
    entrypoints: ["src/client.tsx", ".output/style.css"],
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
    plugins: [
      {
        name: "react-compiler",
        setup(build) {
          build.onLoad({ filter: /\/src\/.*\.tsx$/ }, async ({ path }) => {
            const { code, errors } = await transform(path, await Bun.file(path).text(), {
              jsx: { runtime: "automatic", development: false },
              reactCompiler: { reportDiagnostics: true },
            });
            if (errors.length) throw new Error(errors.map((e) => e.message).join("\n"));
            return { contents: code, loader: "js" };
          });
        },
      },
    ],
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

export async function buildSite() {
  await rm(output, { recursive: true, force: true });
  await cp("public", output, { recursive: true });
  await cp("src/assets/images", output + "/images", { recursive: true });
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
    const data = JSON.stringify(page).replaceAll("<", "\\u003c");
    const path =
      page.path === "/404" || page.path === "/missing-post"
        ? page.path + ".html"
        : (page.path === "/" ? "" : page.path) + "/index.html";
    await Bun.write(
      output + path,
      `<!doctype html><html lang="en"><head>${metadata}</head><body><div id="app">${html}</div><script id="page-data" type="application/json">${data}</script><script type="module" src="${assets.js}"></script></body></html>`,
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
  return Array.from(new Bun.Glob("**/*").scanSync(output)).sort();
}

if (import.meta.main) {
  const files = await buildSite();
  // Static file imports let Bun embed the entire public tree in the executable.
  const imports = files.map(
    (file, i) => `import f${i} from ${JSON.stringify("./public/" + file)} with {type:"file"};`,
  );
  const entries = files.map((file, i) => `[${JSON.stringify("/" + file)},f${i}]`);
  await Bun.write(
    ".output/entry.ts",
    `import {start,createHandler} from "../src/server/http";\nimport {verify} from "../scripts/verify";\n${imports.join("\n")}\nconst files=new Map([${entries.join(",")} ]);\nif (process.argv[2]==="--verify") await verify(createHandler(files),files); else start(files);`,
  );
}
