import { readFile, writeFile } from "node:fs/promises";

const order = [
  "tokens.css",
  "themes.css",
  "base.css",
  "layout.css",
  "components.css",
  "pages.css",
  "charts.css",
  "motion.css",
];

const css = (
  await Promise.all(order.map((file) => readFile(`public/css/${file}`, "utf8")))
).join("\n");
// --check: fail when the committed bundle is not what the source files produce (someone forgot `npm run build`).
if (process.argv.includes("--check")) {
  const current = await readFile("public/css/app.css", "utf8").catch(() => "");
  if (current !== css) {
    console.error("public/css/app.css is out of date. Run `npm run build` and commit the result.");
    process.exit(1);
  }
  console.log("public/css/app.css matches its source files.");
} else {
  await writeFile("public/css/app.css", css);
  console.log(`Built public/css/app.css (${Buffer.byteLength(css)} bytes).`);
}
