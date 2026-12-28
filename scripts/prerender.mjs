// Most AI crawlers and link previews do not run JavaScript. This writes the rendered page into
// dist/index.html so they can read it, and adds the structured data and llms.txt.
import { readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { build } from "vite";

const out = new URL("../dist/", import.meta.url);
const server = new URL("../dist-ssr/", import.meta.url);

await build({ logLevel: "warn", build: { ssr: "src/crawlers.jsx", outDir: "dist-ssr" } });
const { description, markup, structuredData, llmsTxt } = createRequire(import.meta.url)("../dist-ssr/crawlers.js");
await rm(server, { recursive: true });

const page = new URL("index.html", out);
let html = await readFile(page, "utf8");
if (!html.includes(description)) throw new Error("index.html and src/profile.js describe different things");
const fill = (slot, content) => {
  if (!html.includes(slot)) throw new Error(`index.html has no ${slot}`);
  html = html.replace(slot, () => content);
};
fill('<div id="root"></div>', `<div id="root">${markup()}</div>`);
fill("</head>", `  <script type="application/ld+json">${structuredData}</script>\n  </head>`);

await writeFile(page, html);
await writeFile(new URL("llms.txt", out), llmsTxt);
