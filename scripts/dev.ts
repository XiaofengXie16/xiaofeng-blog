import { buildSite } from "./build";
import { loadSite, start } from "../src/server/http";
const files = await buildSite();
const server = start(
  await loadSite(new Map(files.map((file) => ["/" + file, ".output/public/" + file]))),
);
console.log(server.url.href);
