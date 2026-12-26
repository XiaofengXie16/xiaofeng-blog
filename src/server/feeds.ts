import { PAGES } from "~/constants/pages";
import { SITE_DESCRIPTION, SITE_TITLE } from "~/constants/site";
import type { BlogPostSummary } from "~/utils/blogData";
import { buildRss, buildSitemap } from "~/utils/feeds";

/** Content types for the generated feed files, by URL path. */
export const FEED_TYPES: Record<string, string> = {
  "/rss.xml": "application/rss+xml; charset=utf-8",
  "/sitemap.xml": "application/xml; charset=utf-8",
  "/robots.txt": "text/plain; charset=utf-8",
};

/** RSS, sitemap and robots.txt for a site origin. Written at build time. */
export function feedFiles(origin: string, posts: BlogPostSummary[]): Record<string, string> {
  return {
    "/rss.xml": buildRss({ origin, title: SITE_TITLE, description: SITE_DESCRIPTION, posts }),
    "/sitemap.xml": buildSitemap({ origin, paths: PAGES.map((page) => page.to), posts }),
    "/robots.txt": ["User-agent: *", "Allow: /", "", `Sitemap: ${origin}/sitemap.xml`, ""].join(
      "\n",
    ),
  };
}
