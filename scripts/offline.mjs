import { readdirSync, writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && d.name !== "sw.js" && !d.name.endsWith(".woff"))
  .map((d) => d.parentPath.slice(4) + "/" + d.name);
const hash = createHash("sha256");
for (const f of files) hash.update(readFileSync("dist" + f));
const sw = readFileSync("scripts/worker.js", "utf8");
const version = "dartly-" + hash.update(sw).digest("hex").slice(0, 12);
writeFileSync(
  "dist/sw.js",
  "const CACHE=" +
    JSON.stringify(version) +
    ", FILES=" +
    JSON.stringify([...files, "/"]) +
    ";\n" +
    sw,
);
