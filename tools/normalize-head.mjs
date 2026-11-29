// Make every static page use the one bundled stylesheet and the theme bootstrap script, so that
// the chosen theme (System, Light, Dark, Hacker, Midnight, Sunrise, High contrast) applies
// everywhere - legal pages, docs, FAQ, "Why SkillTube" posts - not only inside the app.
// Usage: node tools/normalize-head.mjs [--check]
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const check = process.argv.includes("--check");
const root = "public";
const skip = new Set(["vendor", "fonts", "image"]);
// One stylesheet link, then any further ones. Only the space BETWEEN links is removed, never the
// space after the last link, so a page written by the generators is left exactly as it is.
const oneLink = String.raw`<link rel="stylesheet" href="/css/(?:tokens|themes|base|layout|components|pages|charts|motion|app)\.css">`;
const links = new RegExp(`${oneLink}(?:\\s*${oneLink})*`, "g");
const boot = '<script src="/js/theme-boot.js"></script>';

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!skip.has(entry.name)) yield* walk(full); }
    else if (entry.name.endsWith(".html")) yield full;
  }
}

let changed = 0;
for await (const file of walk(root)) {
  const html = await readFile(file, "utf8");
  if (!/<link rel="stylesheet" href="\/css\//.test(html)) continue; // worker-only or css-free page
  let out = html.replace(links, '<link rel="stylesheet" href="/css/app.css">');
  if (!out.includes("/js/theme-boot.js")) out = out.replace('<link rel="stylesheet" href="/css/app.css">', `${boot}<link rel="stylesheet" href="/css/app.css">`);
  if (out !== html) {
    changed += 1;
    if (check) console.log(`needs normalising: ${file}`);
    else await writeFile(file, out);
  }
}
if (check && changed) { console.error(`${changed} page(s) need: node tools/normalize-head.mjs`); process.exit(1); }
console.log(check ? "All static pages use app.css and theme-boot.js." : `Normalised ${changed} page(s).`);
