import { getSiteUrl } from "~/constants/site";

export const robots = () => {
  const body = ["User-agent: *", "Allow: /", "", `Sitemap: ${getSiteUrl()}/sitemap.xml`, ""].join(
    "\n",
  );

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
