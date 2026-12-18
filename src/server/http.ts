import { askAI } from "./ai.functions";
import { askAIInputSchema } from "./assistant";
import { robots } from "./robots";
import { rss } from "./rss";
import { sitemap } from "./sitemap";
import { logError } from "~/utils/logger";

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

function requestPath(url: string): string | undefined {
  try {
    return new URL(url).pathname;
  } catch {
    return undefined;
  }
}

export function createHandler(files: Map<string, string>) {
  const handle = async (request: Request): Promise<Response> => {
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
    const file = files.get(path) ?? files.get((path === "/" ? "" : path) + "/index.html");
    const fallback = files.get(path.startsWith("/blog/") ? "/missing-post.html" : "/404.html");
    if (!file && !fallback) return new Response(null, { status: 404 });
    const body = Bun.file(file ?? fallback!);
    return new Response(body, {
      status: file ? 200 : 404,
      headers: {
        "Content-Type": body.type || "application/octet-stream",
        "Cache-Control":
          file && path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
      },
    });
  };
  return async (request: Request): Promise<Response> => {
    try {
      return await handle(request);
    } catch (err) {
      // An uncaught handler exception used to vanish into Bun's stderr with
      // nothing tying it to the request that caused it. Log it with the route
      // and the error, then rethrow so the response is unchanged.
      logError(
        "server.request_error",
        { method: request.method, path: requestPath(request.url) },
        err,
      );
      throw err;
    }
  };
}
export function start(files: Map<string, string>) {
  return Bun.serve({
    hostname: process.env.HOST ?? "0.0.0.0",
    port: Number(process.env.PORT ?? 3000),
    maxRequestBodySize: 64 * 1024,
    fetch: createHandler(files),
  });
}
