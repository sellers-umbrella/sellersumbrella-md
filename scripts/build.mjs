// Writes public/<path>.md for every URL in the sitemap
import { mkdir, writeFile, rm } from "node:fs/promises";
import { dirname } from "node:path";
import TurndownService from "turndown";

const SITE = "https://sellersumbrella.com";
const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status + " " + url);
  return res.text();
};

const xml = await get(SITE + "/sitemap.xml");
const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
if (!urls.length) throw new Error("No URLs in sitemap");

const drop = ["SCRIPT", "STYLE", "NOSCRIPT", "IFRAME", "SVG", "FORM", "NAV", "HEADER", "FOOTER", "HEAD", "TITLE"];
let failed = 0;
await rm("public", { recursive: true, force: true });

for (const url of urls) {
  try {
    const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });
    td.remove((n) => drop.includes(n.nodeName.toUpperCase()) || /(^|\s)(w-nav|navbar-wrap|footer|hide|w-condition-invisible|read-time-content)(\s|$)/.test(n.getAttribute("class") || ""));
    td.addRule("absoluteLinks", {
      filter: (n) => n.nodeName === "A" && n.getAttribute("href"),
      replacement: (text, n) => {
        const label = text.replace(/\s+/g, " ").trim();
        return label ? `[${label}](${new URL(n.getAttribute("href"), url).href})` : "";
      },
    });
    const html = await get(url);
    const title = (html.match(/<title>([^<]*)<\/title>/i)?.[1] || "").trim();
    const path = new URL(url).pathname.replace(/\/$/, "") || "/index";
    const file = "public" + path + ".md";
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, `---\ntitle: ${JSON.stringify(title)}\nsource: ${url}\n---\n\n${td.turndown(html)}\n`);
  } catch (e) {
    failed++;
    console.error(url, e.message);
  }
}
console.log(`${urls.length - failed} of ${urls.length} pages written`);
if (failed > urls.length / 10) process.exit(1);
