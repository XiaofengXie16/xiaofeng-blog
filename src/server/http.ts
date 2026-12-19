import { askAI } from "./ai.functions";
import { askAIInputSchema } from "./assistant";
import { robots } from "./robots";
import { rss } from "./rss";
import { sitemap } from "./sitemap";

/** URL path → file to serve, e.g. "/assets/client-1a2b.js" → its embedded path. */
export type SiteFiles = Map<string, string>;
/** URL path → precompressed copies of that file, written by scripts/build.tsx. */
export type SiteEncodings = Map<string, { br?: string; gzip?: string }>;
type Encoding = "br" | "gzip";
type Variant = { body: Uint8Array<ArrayBuffer>; etag: string; encoding?: Encoding };
type Entry = { type: string; cacheControl: string; variants: Variant[] };
type Handler = (request: Request) => Promise<Response>;

async function assistant(request: Request) {
  if (request.method !== "POST")
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json" ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 415 });
  const input = askAIInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Invalid question" }, { status: 400 });
  return Response.json(await askAI(input.data), { headers: { "Cache-Control": "no-store" } });
}

// Assets and images have content-hashed names, so they never change.
const cacheControlFor = (path: string) =>
  /^\/(?:assets|images)\//.test(path) ? "public, max-age=31536000, immutable" : "no-cache";

async function variant(file: string, encoding?: Encoding): Promise<Variant> {
  const body = new Uint8Array(await Bun.file(file).arrayBuffer());
  const etag = `"${Bun.hash(body).toString(36)}${encoding ? "-" + encoding : ""}"`;
  return encoding ? { body, etag, encoding } : { body, etag };
}

/** Encodings the client accepts, from Accept-Encoding, ignoring q=0. */
function accepted(request: Request) {
  const result = new Set<string>();
  for (const part of (request.headers.get("accept-encoding") ?? "").split(",")) {
    const [name, ...params] = part.trim().toLowerCase().split(";");
    if (name && !params.some((p) => /^\s*q=0(\.0*)?\s*$/.test(p))) result.add(name);
  }
  return result;
}

const notModified = (request: Request, etag: string) =>
  request.headers
    .get("if-none-match")
    ?.split(",")
    .some((tag) => {
      const value = tag.trim().replace(/^W\//, "");
      return value === "*" || value === etag;
    }) ?? false;

/** Serves one preloaded file: the smallest variant the client accepts, with ETag and 304s. */
function respond(request: Request, entry: Entry, status: number) {
  const encodings = accepted(request);
  // Variants are ordered smallest first, identity last.
  const chosen =
    entry.variants.find((v) => !v.encoding || encodings.has(v.encoding)) ?? entry.variants.at(-1)!;
  const headers: Record<string, string> = {
    "Content-Type": entry.type,
    "Cache-Control": entry.cacheControl,
    ETag: chosen.etag,
  };
  if (entry.variants.length > 1) headers["Vary"] = "Accept-Encoding";
  if (chosen.encoding) headers["Content-Encoding"] = chosen.encoding;
  if (status === 200 && notModified(request, chosen.etag))
    return new Response(null, { status: 304, headers });
  return new Response(chosen.body, { status, headers });
}

/**
 * Loads every page and asset into memory once, with its precompressed copies,
 * and returns the request handler plus Bun.serve routes for files that have
 * no compressed copies (images, fonts), which Bun serves natively with ETags.
 */
export async function loadSite(files: SiteFiles, encodings: SiteEncodings = new Map()) {
  const entries = new Map<string, Entry>();
  await Promise.all(
    [...files].map(async ([path, file]) => {
      const copies = encodings.get(path) ?? {};
      const variants = await Promise.all([
        ...(copies.br ? [variant(copies.br, "br")] : []),
        ...(copies.gzip ? [variant(copies.gzip, "gzip")] : []),
        variant(file),
      ]);
      variants.sort(
        (a, b) => (a.encoding ? 0 : 1) - (b.encoding ? 0 : 1) || a.body.length - b.body.length,
      );
      const type = Bun.file(file).type || "application/octet-stream";
      entries.set(path, { type, cacheControl: cacheControlFor(path), variants });
    }),
  );

  const lookup = (path: string) =>
    entries.get(path) ?? entries.get((path === "/" ? "" : path) + "/index.html");

  const handle: Handler = async (request) => {
    let path: string;
    try {
      path = decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "") || "/";
    } catch {
      return new Response(null, { status: 400 });
    }
    if (path === "/api/ask") return assistant(request);
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    if (path === "/rss.xml") return rss();
    if (path === "/sitemap.xml") return sitemap();
    if (path === "/robots.txt") return robots();
    const entry = lookup(path);
    if (entry) return respond(request, entry, 200);
    const fallback = entries.get(path.startsWith("/blog/") ? "/missing-post.html" : "/404.html");
    return fallback ? respond(request, fallback, 404) : new Response(null, { status: 404 });
  };

  const routes: Record<string, { GET: Response | Handler }> = {};
  for (const [path, entry] of entries) {
    if (path === "/404.html" || path === "/missing-post.html") continue;
    const only = entry.variants.length === 1 ? entry.variants[0]! : undefined;
    const route = only
      ? new Response(only.body, {
          headers: { "Content-Type": entry.type, "Cache-Control": entry.cacheControl },
        })
      : handle;
    if (path.endsWith("/index.html")) {
      const page = path.slice(0, -"index.html".length);
      routes[page] = { GET: route };
      if (page !== "/") routes[page.slice(0, -1)] = { GET: route };
    } else routes[path] = { GET: route };
  }
  return { handle, routes };
}

export function start({ handle, routes }: Awaited<ReturnType<typeof loadSite>>) {
  return Bun.serve({
    hostname: process.env.HOST ?? "0.0.0.0",
    port: Number(process.env.PORT ?? 3000),
    maxRequestBodySize: 64 * 1024,
    routes,
    fetch: handle,
  });
}
