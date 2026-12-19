import { BOOKS } from "~/constants/book";
import { TOOLS } from "~/constants/tool";
import { SITE_URL } from "~/constants/site";
import { getAllBlogPostSummaries } from "~/utils/blogData";
import type { SiteData } from "./http";

/** Gathers SiteData at build time (and for the dev server). */
export const collectSiteData = (): SiteData => ({
  origin: SITE_URL,
  posts: getAllBlogPostSummaries(),
  tools: TOOLS.map(({ name, category, description }) => ({ name, category, description })),
  books: BOOKS.map(({ name }) => ({ name })),
});
