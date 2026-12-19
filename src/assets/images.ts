import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Image URLs are content-hashed so they can be cached forever, and raster
 * images are served as WebP. `imageUrl` runs as a Bun macro (imported
 * `with { type: "macro" }`), so the hashed URL is inlined when the bundle and
 * the prerender are built; scripts/build.tsx writes the files to match.
 */
export const IMAGE_DIR = join(import.meta.dir, "images");

/** Bump to give every image a new URL when processing changes. */
const PIPELINE = 1;

/** Rasters no bigger than this are icons, drawn at 28px: stored at 64px. */
export const ICON_SOURCE_MAX = 160;
export const ICON_SIZE = 64;

export function imageFileName(file: string, source: Uint8Array) {
  const base = file.replace(/\.[^.]+$/, "");
  const ext = file.endsWith(".svg") ? "svg" : "webp";
  return `${base}-${Bun.hash(source, PIPELINE).toString(36)}.${ext}`;
}

/** The served URL for a file in src/assets/images. */
export function imageUrl(file: string): string {
  return "/images/" + imageFileName(file, readFileSync(join(IMAGE_DIR, file)));
}
