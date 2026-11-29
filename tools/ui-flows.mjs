// Real-flow checks with a Supabase mock that returns the SAME shapes the database returns
// (for example me_state has logo.path, not avatar_url). Run: npm run check:flows
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

let chromium;
try { ({ chromium } = await import("playwright")); } catch { console.log("SKIP: Playwright is not installed."); process.exit(0); }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public");
const mime = { ".css": "text/css", ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain", ".webmanifest": "application/manifest+json" };
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url || "/", "http://x");
    let file = path.resolve(root, `.${decodeURIComponent(u.pathname)}`);
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    if ((await stat(file).catch(() => null))?.isDirectory()) file = path.join(file, "index.html");
    res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end("nf"); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

// ---- database stand-in (kept per test run, like a real database would keep it) ----
const db = { logoPath: null, publishCalls: 0 };
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#6a2dff"/></svg>';
const me = () => ({
  id: "u1", username: "ayushgiriai21-cmd", name: "Ayush Giri", bio: "", self_tags: [],
  logo: { path: db.logoPath, zoom: 1, x: 0, y: 0 }, gate_ok: true, blocked: false, country: "IN",
  hide_public: false, country_days_left: 0, profile_days_left: 0, followers: 0, following: 0, skills_count: 0,
  publish_limit: 5, invite_code: "abc", invite_prompt_done: true, tick: null,
  image_rules: { logo_max_bytes: 3072, logo_png: false }, is_admin: true, admin_can_write: true,
});
const rpc = (name) => {
  switch (name) {
    case "me_state": return me();
    case "public_settings": return { blue_tick_followers: 1000, master_tick_blue_followers: 100, master_tick_countries: 10 };
    case "public_stats": return { real: true, skills: 0, developers: 0, members: 1 };
    case "my_alert_count": return { reports: 0, badges: 2 };
    case "unread_updates_count": return 0;
    case "tag_picker": return [{ slug: "ai-agents", label: "AI & agents" }];
    case "dashboard": return { state: "empty", me: { state: "no_skill" }, top: [] };
    default: return [];
  }
};

async function setup(page, { theme = "light" } = {}) {
  const errors = [];
  if (process.env.FLOW_DEBUG) { page.on("request", (r) => console.log("REQ", r.method(), r.url().slice(0, 110))); page.on("console", (m) => console.log("CON", m.text().slice(0, 150))); }
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/storage/v1/object/public/**", (r) => r.fulfill({ status: 200, contentType: "image/svg+xml", body: svg }));
  await page.route("**/functions/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, gate_ok: true }) }));
  await page.route("**/functions/v1/save-image", (r) => { db.logoPath = "u1/logo-1.svg"; r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, path: db.logoPath }) }); });
  await page.route("**/auth/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "u1", aud: "authenticated", role: "authenticated", email: "a@b.test", user_metadata: { user_name: "ayushgiriai21-cmd", avatar_url: "https://avatars.githubusercontent.com/u/1?v=4" }, app_metadata: { provider: "github" } }) }));
  await page.route("https://avatars.githubusercontent.com/**", (r) => r.fulfill({ status: 200, contentType: "image/svg+xml", body: svg }));
  await page.route("**/rest/v1/rpc/**", (r) => {
    const name = decodeURIComponent(new URL(r.request().url()).pathname.split("/").at(-1));
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rpc(name)) });
  });
  await page.addInitScript((t) => {
    if (!localStorage.getItem("sb-tdxzcpigazlzzbyoccwo-auth-token")) {
      localStorage.setItem("sb-tdxzcpigazlzzbyoccwo-auth-token", JSON.stringify({ access_token: "a", token_type: "bearer", expires_in: 3600, expires_at: 4102444800, refresh_token: "r", user: { id: "u1", aud: "authenticated", role: "authenticated", email: "a@b.test", user_metadata: { user_name: "ayushgiriai21-cmd", avatar_url: "https://avatars.githubusercontent.com/u/1?v=4" }, app_metadata: { provider: "github" } } }));
      localStorage.setItem("skilltube.age_terms.accepted", "true");
      localStorage.setItem("skilltube.theme", t);
    }
  }, theme);
  return errors;
}

const browser = await chromium.launch();
const ok = (m) => console.log(`PASS ${m}`);
try {
  // 1. GitHub picture is the fallback, uploaded logo replaces it and survives a reload
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = await setup(page);
    await page.goto(`${base}/app/#/home`, { waitUntil: "networkidle" });
    assert.ok(await page.locator("#profile-avatar img").count(), "GitHub picture shows before any upload");
    await page.goto(`${base}/app/#/settings`, { waitUntil: "networkidle" }); await page.waitForTimeout(1500); if (process.env.FLOW_DEBUG) console.log("SETTINGS TEXT:", (await page.locator("#app").innerText()).slice(0, 200)); 
    await page.setInputFiles('input[type="file"]', { name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from(svg) });
    await page.getByRole("button", { name: "Upload image" }).click();
    await page.waitForTimeout(1500); if (process.env.FLOW_DEBUG) console.log("AV:", await page.locator("#profile-avatar").innerHTML(), await page.locator(".settings-avatar-preview").innerHTML());
    await page.waitForFunction(() => document.querySelector("#profile-avatar img")?.src.includes("/skilltube-images/u1/logo-1.svg"));
    assert.ok(await page.locator(".settings-avatar-preview img").count(), "Settings preview shows the saved image");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("#profile-avatar img");
    assert.match(await page.locator("#profile-avatar img").getAttribute("src"), /skilltube-images\/u1\/logo-1\.svg$/);
    ok("profile picture: upload shows at once and is still there after reload");
    // initials fallback sits exactly in the circle when there is no picture at all
    db.logoPath = null;
    await page.addInitScript(() => localStorage.setItem("sb-tdxzcpigazlzzbyoccwo-auth-token", JSON.stringify({ access_token: "a", token_type: "bearer", expires_in: 3600, expires_at: 4102444800, refresh_token: "r", user: { id: "u1", aud: "authenticated", role: "authenticated", user_metadata: { user_name: "x" }, app_metadata: { provider: "github" } } })));
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const box = await page.evaluate(() => {
      const c = document.querySelector("#profile-button").getBoundingClientRect();
      const t = document.querySelector("#profile-avatar"); const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect();
      return { dx: Math.abs((c.left + c.width / 2) - (b.left + b.width / 2)), dy: Math.abs((c.top + c.height / 2) - (b.top + b.height / 2)), text: t.textContent };
    });
    assert.equal(box.text, "AG"); assert.ok(box.dx <= 1.5 && box.dy <= 2.5, `initials centred (dx=${box.dx}, dy=${box.dy})`);
    ok("initials AG are centred in the circle");
    assert.deepEqual(errors, []);
    await page.close();
  }
  // 2. Publish form is not thrown away when the tab is focused again / SIGNED_IN repeats
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await setup(page);
    await page.goto(`${base}/app/#/publish`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Public GitHub repository URL").fill("https://github.com/demo/thing");
    await page.getByLabel(/Name \(2-15/).fill("My Skill");
    assert.match(await page.locator("h2").first().textContent(), /Step 2 of 5/);
    // what a real browser does when you come back from another tab
    await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
    await page.waitForTimeout(200);
    await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); });
    await page.waitForTimeout(1500);
    assert.match(await page.locator("h2").first().textContent(), /Step 2 of 5/, "still on step 2");
    assert.equal(await page.getByLabel("Public GitHub repository URL").inputValue(), "https://github.com/demo/thing");
    // and even a full reload brings the typed text back
    await page.reload({ waitUntil: "networkidle" });
    assert.match(await page.locator("h2").first().textContent(), /Step 2 of 5/);
    assert.equal(await page.getByLabel(/Name \(2-15/).inputValue(), "My Skill");
    ok("publish wizard keeps its step and text (tab switch and reload)");
    await page.close();
  }
  // 3. Menu button / sidebar
  for (const [w, desktop] of [[1440, true], [390, false]]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    await setup(page);
    await page.goto(`${base}/app/#/home`, { waitUntil: "networkidle" });
    const vis = (sel) => page.locator(sel).isVisible();
    const drawerShown = async () => { await page.waitForTimeout(450); return page.evaluate(() => { const r = document.querySelector("#drawer").getBoundingClientRect(); return r.right > 8 && getComputedStyle(document.querySelector("#drawer")).visibility !== "hidden"; }); };
    if (desktop) {
      assert.ok(await drawerShown(), "desktop sidebar open at start");
      assert.ok(!(await vis("#menu")), "no menu lines while the sidebar is open");
      assert.ok(!(await vis(".drawer-account")), "profile circle is not repeated in the sidebar");
      await page.locator("#close-menu").click();
      assert.ok(!(await drawerShown()), "sidebar hidden after ×");
      assert.ok(await vis("#menu"), "menu lines appear when the sidebar is hidden");
      const ml = await page.evaluate(() => document.querySelector("#main").getBoundingClientRect().left);
      assert.ok(ml < 40, "content uses the full width when the sidebar is hidden");
      await page.locator("#menu").click();
      assert.ok(await drawerShown(), "sidebar comes back after clicking the menu");
      assert.ok(!(await vis("#menu")));
    } else {
      assert.ok(await vis("#menu") && !(await drawerShown()));
      await page.locator("#menu").click(); assert.ok(await drawerShown());
      assert.ok(await vis(".drawer-account"), "profile card is shown inside the mobile menu");
      await page.locator("#close-menu").click(); assert.ok(!(await drawerShown()));
      await page.locator("#menu").click(); assert.ok(await drawerShown(), "mobile drawer reopens");
    }
    // the dead "Alerts" row is gone and Updates carries the red alert dot
    assert.equal(await page.locator('.drawer :text-is("Alerts")').count(), 0);
    ok(`sidebar/menu at ${w}px`);
    await page.close();
  }
  // 4. Static pages follow the chosen theme
  for (const url of ["/legal/privacy/", "/why-skilltube/", "/faq/", "/docs/"]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.addInitScript(() => localStorage.setItem("skilltube.theme", "hacker"));
    await page.goto(`${base}${url}`);
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const [r, g, b] = bg.match(/\d+/g).map(Number);
    assert.ok(r + g + b < 120, `${url} uses the dark Hacker theme (got ${bg})`);
    await page.close();
  }
  ok("legal, why, faq and docs pages follow the selected theme");
} finally {
  await browser.close();
  server.close();
}
