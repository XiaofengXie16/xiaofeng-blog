import { buildSite } from "./build";
import { loadSite, start } from "../src/server/http";
import { collectSiteData } from "../src/server/siteData";
const files = await buildSite();
const server = start(
  await loadSite(
    new Map(files.map((file) => ["/" + file, ".output/public/" + file])),
    new Map(),
    collectSiteData(),
  ),
);
console.log(server.url.href);
