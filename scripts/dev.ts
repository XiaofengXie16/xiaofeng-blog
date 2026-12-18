import { buildSite } from "./build";
import { start } from "../src/server/http";
const files = await buildSite();
const server = start(new Map(files.map((file) => ["/" + file, ".output/public/" + file])));
console.log(server.url.href);
