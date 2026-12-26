/*
 * Purpose: Start the single-page app, route navigation, and enforce account setup gates.
 * Called by: the module script in public/app/index.html.
 * Security: Treat route parameters and backend data as untrusted; server-side authorization remains authoritative.
 */
import { hashRoute, routeParts } from "./router.js";
import { getSession, signIn, gateSession, takeReturnTo } from "./auth.js";
import { showError } from "./errors.js";
import { state } from "./state.js";
import { ageGate } from "./components/dialogs.js";
import { renderCountryPicker } from "./components/country-picker.js";
import { refreshNotificationDots } from "./components/notification-dots.js";
import { call } from "./api.js";
import { onAuthChange } from "./auth.js";
import { signOut } from "./auth.js";
import { topicSlugs, topicLabels } from "./topics.js";
import { mountThemePicker, syncSystemTheme } from "./components/theme-picker.js";
import { renderAvatar } from "./components/avatar.js";
import { imageSource } from "./components/cards.js";
import "./rules.js";

const app = document.querySelector("#app");
const drawer = document.querySelector("#drawer");
const menu = document.querySelector("#menu");
const closeMenu = document.querySelector("#close-menu");
const backdrop = document.querySelector("#drawer-backdrop");
const railTip = document.querySelector("#rail-tip");
const desktopQuery = matchMedia("(min-width: 1024px)");
const isDesktop = () => desktopQuery.matches;
// Earlier versions remembered an open or closed sidebar; the desktop icon rail is always visible now.
try { localStorage.removeItem("skilltube.sidebarCollapsed"); } catch {}

// Open or close the full menu. Only phones and small tablets use it; desktop keeps the icon rail.
function setMenuOpen(open, { returnFocus = false } = {}) {
  const wanted = open && !isDesktop();
  document.body.classList.toggle("nav-open", wanted);
  document.body.classList.toggle("drawer-lock", wanted);
  if (backdrop) backdrop.hidden = !wanted;
  menu.setAttribute("aria-expanded", String(wanted));
  menu.setAttribute("aria-label", wanted ? "Close menu" : "Open menu");
  // A closed phone menu must not be reachable with the keyboard or a screen reader.
  const tucked = !isDesktop() && !wanted;
  drawer.setAttribute("aria-hidden", String(tucked));
  drawer.inert = tucked;
  hideRailTip();
  if (wanted) closeMenu?.focus();
  else if (returnFocus) menu.focus();
}

// The rail shows a link's name beside its icon for about a second after a click or tap,
// and for as long as the mouse pointer or keyboard focus stays on it.
let tipTimer = 0;
function hideRailTip() {
  clearTimeout(tipTimer);
  railTip?.classList.remove("show");
}
function showRailTip(link, holdMs = 0) {
  if (!railTip || !isDesktop()) return;
  const name = link.querySelector(".nav-label")?.textContent?.trim();
  if (!name) return;
  clearTimeout(tipTimer);
  const box = link.getBoundingClientRect();
  railTip.textContent = name;
  railTip.style.left = `${Math.round(box.right + 12)}px`;
  railTip.style.top = `${Math.round(box.top + box.height / 2)}px`;
  railTip.classList.add("show");
  if (holdMs) tipTimer = setTimeout(hideRailTip, holdMs);
}
const railLink = (node) => (node instanceof Element ? node.closest("nav a") : null);
drawer.addEventListener("click", (event) => {
  const link = railLink(event.target);
  if (!link) return;
  if (isDesktop()) showRailTip(link, 1000);
  // Close after the browser has followed the link.
  else setTimeout(() => setMenuOpen(false), 0);
});
drawer.addEventListener("pointerover", (event) => {
  const link = railLink(event.target);
  if (link && event.pointerType === "mouse") showRailTip(link);
});
drawer.addEventListener("pointerout", (event) => {
  if (event.pointerType === "mouse" && !railLink(event.relatedTarget)) hideRailTip();
});
drawer.addEventListener("focusin", (event) => {
  const link = railLink(event.target);
  if (link?.matches(":focus-visible")) showRailTip(link);
});
drawer.addEventListener("focusout", hideRailTip);
drawer.addEventListener("scroll", hideRailTip, { passive: true });

menu.addEventListener("click", () => setMenuOpen(!document.body.classList.contains("nav-open")));
closeMenu?.addEventListener("click", () => setMenuOpen(false, { returnFocus: true }));
backdrop?.addEventListener("click", () => setMenuOpen(false, { returnFocus: true }));
document.addEventListener("keydown", (event) => {
  const open = document.body.classList.contains("nav-open");
  if (event.key === "Escape") {
    hideRailTip();
    if (open) setMenuOpen(false, { returnFocus: true });
  } else if (event.key === "Tab" && open) {
    const focusable = [...drawer.querySelectorAll("a,button")].filter((node) => !node.hidden && node.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
desktopQuery.addEventListener("change", () => setMenuOpen(false));
setMenuOpen(false);

const topicChips = document.querySelector("#topic-chips");
// Build the topic row once; later calls only move the highlight so the row keeps its scroll position.
function renderTopicChips() {
  if (!topicChips) return;
  const params = new URLSearchParams(location.hash.split("?")[1] || "");
  const active = params.get("topic") || params.get("q") || "";
  const [page] = routeParts(hashRoute());
  const entries = [["All", ""], ...topicSlugs.map((topic) => [topicLabels[topic] || topic, topic])];
  if (topicChips.children.length !== entries.length) {
    topicChips.replaceChildren(
      ...entries.map(([label, topic]) => {
        const link = document.createElement("a");
        link.className = "chip";
        link.href = topic ? `#/search?q=${encodeURIComponent(topic)}&topic=${encodeURIComponent(topic)}` : "#/search";
        link.dataset.topic = topic;
        link.textContent = label;
        return link;
      }),
    );
  }
  let current = null;
  for (const link of topicChips.children) {
    const topic = link.dataset.topic;
    const on = topic ? active === topic : (page === "home" || page === "search") && !active;
    link.classList.toggle("active", on);
    if (on) {
      link.setAttribute("aria-current", "page");
      current = link;
    } else link.removeAttribute("aria-current");
  }
  // Bring the highlighted topic into view when it is off-screen (for example after a deep link).
  if (current) {
    const row = topicChips.getBoundingClientRect();
    const box = current.getBoundingClientRect();
    if (box.left < row.left + 24 || box.right > row.right - 24) {
      topicChips.scrollLeft += box.left - row.left - (row.width - box.width) / 2;
    }
  }
}
// A mouse wheel scrolls the topic row sideways (it has no visible scrollbar).
topicChips?.addEventListener(
  "wheel",
  (event) => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || topicChips.scrollWidth <= topicChips.clientWidth) return;
    topicChips.scrollLeft += event.deltaY;
    event.preventDefault();
  },
  { passive: false },
);

const themeButton = document.querySelector("#theme-button");
const themeMenu = document.createElement("div");
themeMenu.className = "theme-menu card";
themeMenu.setAttribute("role","menu");
themeMenu.hidden = true;
themeButton?.parentElement.append(themeMenu);
mountThemePicker(themeMenu, themeButton);
themeButton?.addEventListener("click", () => {
  themeMenu.hidden = !themeMenu.hidden;
  themeButton.setAttribute("aria-expanded", String(!themeMenu.hidden));
});
document.addEventListener("click", (event) => {
  if (themeMenu && !themeMenu.hidden && !themeMenu.contains(event.target) && event.target !== themeButton && !themeButton?.contains(event.target)) {
    themeMenu.hidden = true;
    themeButton?.setAttribute("aria-expanded","false");
  }
});
if (matchMedia("(prefers-color-scheme: dark)").addEventListener) {
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncSystemTheme);
}

const topSearch = document.querySelector("#top-search");
const topSearchInput = document.querySelector("#top-search-input");
const searchToggle = document.querySelector("#search-toggle");
// Open or close the phone search row under the top bar.
function setSearchOpen(open) {
  document.querySelector(".app-header")?.classList.toggle("search-open", open);
  searchToggle?.setAttribute("aria-expanded", String(open));
  searchToggle?.setAttribute("aria-label", open ? "Close search" : "Open search");
}
searchToggle?.addEventListener("click", () => {
  const open = !document.querySelector(".app-header")?.classList.contains("search-open");
  setSearchOpen(open);
  if (open) topSearchInput?.focus();
});
// The top bar is the only search box: it shows the current query on the results page and is empty elsewhere.
function syncSearchBox() {
  if (!topSearchInput || document.activeElement === topSearchInput) return;
  const onResults = routeParts(hashRoute())[0] === "search";
  topSearchInput.value = onResults ? new URLSearchParams(location.hash.split("?")[1] || "").get("q") || "" : "";
}
topSearch?.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = topSearchInput?.value.trim();
  location.hash = query ? `#/search?q=${encodeURIComponent(query)}` : "#/search";
  topSearchInput?.blur();
  setSearchOpen(false);
});

const pageModules = {
  home: "home",
  announcements: "announcements",
  search: "search",
  skill: "skill",
  dev: "dev",
  updates: "updates",
  "my-skills": "my-skills",
  publish: "publish",
  dashboard: "dashboard",
  settings: "settings",
  badges: "badges",
  invite: "invite",
  report: "report",
  admin: "admin",
};
const titles = {
  home: "Home",
  announcements: "Announcements",
  search: "Search",
  publish: "Publish a listing",
  "my-skills": "My listings",
  dashboard: "Dashboard",
  updates: "Updates",
  settings: "Settings",
  badges: "Badges",
  invite: "Invite",
  report: "Report",
  admin: "Admin",
};

function renderBreadcrumb(route, currentTitle = null) {
  const slot = document.querySelector("#breadcrumb-slot");
  if (!slot) return;
  slot.replaceChildren();
  const [page, id] = routeParts(route);
  let title = currentTitle || titles[page] || "SkillTube";
  if (page === "skill" && id) title = "Listing";
  if (page === "dev" && id) title = "Developer";
  const nav = document.createElement("nav");
  nav.className = "breadcrumb";
  nav.setAttribute("aria-label","Breadcrumb");
  const skillLink = document.createElement("a");
  skillLink.href = "#/home";
  skillLink.textContent = "SkillTube";
  const current = document.createElement("h1");
  current.textContent = title;
  current.setAttribute("aria-current","page");
  nav.append(skillLink, document.createTextNode(" / "), current);
  slot.append(nav);
  let marked = false;
  document.querySelectorAll(".drawer nav a").forEach((link) => {
    const activeRoute = !marked && link.getAttribute("href") === `#/${page}`;
    if (activeRoute) marked = true;
    link.classList.toggle("active", activeRoute);
    if (activeRoute) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
}

// Load page.
async function loadPage(route, app) {
  const [page, id] = routeParts(route);
  const moduleName = pageModules[page];
  if (!moduleName) {
    const p = document.createElement("p");
    p.textContent = "Nothing here yet.";
    app.append(p);
    return;
  }
  const mod = await import(`./pages/${moduleName}.js`);
  await mod.render(app, { id, route, state });
}

async function renderSignedOutHome({ h, p, authError, button }) {
  const welcome = document.createElement("section");
  welcome.className = "welcome-layout";
  const message = document.createElement("div");
  message.className = "welcome-message";
  h.textContent = "Find and share useful AI resources.";
  p.textContent = "Browse a developer-built directory of skills, agents, MCP servers, datasets and tools.";
  button.textContent = "Sign in with GitHub";
  message.append(h, p, authError, button);

  const features = document.createElement("div");
  features.className = "welcome-features";
  for (const [icon, title, description] of [
    ["search","Discover clearly","Compare public AI resources with structured topics and listing details."],
    ["users","Meet developers","Explore public developer channels and the work behind each listing."],
    ["code","Keep ownership","Every listing points back to its public GitHub repository."],
  ]) {
    const card = document.createElement("article");
    card.className = "card welcome-feature";
    const symbol = document.createElementNS("http://www.w3.org/2000/svg","svg");
    symbol.setAttribute("aria-hidden","true");
    const use = document.createElementNS("http://www.w3.org/2000/svg","use");
    use.setAttribute("href",`/icons.svg#${icon}`);
    symbol.append(use);
    const heading = document.createElement("h3");
    heading.textContent = title;
    const detail = document.createElement("p");
    detail.textContent = description;
    card.append(symbol,heading,detail);
    features.append(card);
  }
  welcome.append(message,features);
  app.append(welcome);

  const [tagsResult, searchResult] = await Promise.allSettled([
    call("trending_tags"),
    call("public_search",{p_q:"",p_page:0}),
  ]);
  if (tagsResult.status === "fulfilled" && Array.isArray(tagsResult.value) && tagsResult.value.length) {
    const section = document.createElement("section");
    section.className = "welcome-public-section";
    const heading = document.createElement("h2");
    heading.textContent = "Trending";
    const chips = document.createElement("div");
    chips.className = "chips";
    for (const item of tagsResult.value.slice(0,12)) {
      const tag = item.slug || item;
      const link = document.createElement("a");
      link.className = "chip";
      link.href = `#/search?q=${encodeURIComponent(tag)}`;
      link.textContent = tag;
      chips.append(link);
    }
    section.append(heading,chips);
    app.append(section);
  }
  const items = searchResult.status === "fulfilled" ? searchResult.value?.items : null;
  if (Array.isArray(items) && items.length) {
    const section = document.createElement("section");
    section.className = "welcome-public-section";
    const heading = document.createElement("h2");
    heading.textContent = "Newest listings";
    const grid = document.createElement("div");
    grid.className = "listing-grid";
    const { listingCard } = await import("./components/cards.js");
    for (const item of items.slice(0,6)) grid.append(listingCard(item));
    section.append(heading,grid);
    app.append(section);
  }
}

// The profile menu is wired once; every render only refills its items (adding the click handler
// on each render stacked several handlers that opened and closed the menu in the same click).
const profileButton = document.querySelector("#profile-button");
profileButton?.addEventListener("click", () => {
  const menuNode = document.querySelector("#profile-menu");
  if (!menuNode) return;
  menuNode.hidden = !menuNode.hidden;
  profileButton.setAttribute("aria-expanded", String(!menuNode.hidden));
});
document.addEventListener("click", (event) => {
  const menuNode = document.querySelector("#profile-menu");
  if (menuNode && !menuNode.hidden && !event.target.closest(".profile-wrap")) {
    menuNode.hidden = true;
    profileButton?.setAttribute("aria-expanded", "false");
  }
});
// Choose the picture for the signed-in person: the uploaded logo first, then the GitHub picture.
function profilePicture(account, session) {
  const uploaded = account?.logo?.path ? imageSource({ path: account.logo.path }) : null;
  if (uploaded) return uploaded;
  const github = session?.user?.user_metadata?.avatar_url;
  return typeof github === "string" && /^https:\/\/avatars\.githubusercontent\.com\//.test(github) ? github : null;
}
// Paint the profile circle in the top bar, the sidebar card and the profile menu label.
function paintProfile(account, session) {
  const displayName = account?.name || account?.username || "Your profile";
  const url = profilePicture(account, session);
  const avatar = document.querySelector("#profile-avatar");
  if (avatar) renderAvatar(avatar, displayName, url, 44);
  const drawerAvatar = document.querySelector("#drawer-avatar");
  const drawerName = document.querySelector("#drawer-profile-name");
  if (drawerName) drawerName.textContent = displayName;
  if (drawerAvatar) renderAvatar(drawerAvatar, displayName, url);
  document.querySelector("#profile-button")?.setAttribute("aria-label", `Profile menu for ${displayName}`);
}
// Other pages (Settings) tell the shell that the profile changed; reload it from the backend.
window.addEventListener("skilltube:profile-updated", async () => {
  try {
    const account = await call("me_state");
    state.profile = account;
    paintProfile(account, state.session);
  } catch {
    /* The next full render repaints the profile. */
  }
});

// The person whose page is on screen. Supabase repeats SIGNED_IN whenever the browser tab is
// focused again; the page is rebuilt only when the person really changes (otherwise a half-filled
// publish form would be thrown away).
let renderedUserId = null;
let rendering = false;
let renderAgain = false;
// Run one render at a time. Sign-in fires several events at once; extra requests are merged
// into one more run afterwards. A step that hangs is stopped after 25 seconds with a retry button.
async function render(options = {}) {
  if (rendering) {
    renderAgain = true;
    return;
  }
  rendering = true;
  let timer;
  try {
    await Promise.race([
      renderOnce(options),
      new Promise(
        /* Reject when the render takes too long. */
        (_, reject) => {
          timer = setTimeout(() => reject({ code: "SETUP_TIMEOUT" }), 25000);
        },
      ),
    ]);
  } catch (error) {
    app.replaceChildren();
    showError(app, error?.code || "SETUP_TIMEOUT", error?.arg);
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn";
    retry.textContent = "Try again";
    retry.addEventListener(
      "click",
      /* Handle the click event. */
      () => render(),
    );
    app.append(retry);
  } finally {
    clearTimeout(timer);
    rendering = false;
    if (renderAgain) {
      renderAgain = false;
      render();
    }
  }
}

// Render the signed-out shell, account gates, or active route.
async function renderOnce({ signedOut = false } = {}) {
  const route = hashRoute();
  renderBreadcrumb(route);
  renderTopicChips();
  const adminLink = document.querySelector("#admin-nav");
  if (adminLink) adminLink.hidden = true;
  const drawerSignOut = document.querySelector("#drawer-signout");
  if (drawerSignOut) drawerSignOut.hidden = true;
  try {
    state.session = await getSession();
  } catch (error) {
    app.replaceChildren();
    showError(app, error.code, error.arg);
    return;
  }
  if (!state.session) {
    app.replaceChildren();
    renderBreadcrumb(route, "Sign in");
    const invited = routeParts(route)[0] === "invite" && !signedOut;
    const h = document.createElement("h2");
    h.textContent = signedOut ? "You are signed out" : invited ? "You are invited to SkillTube" : "Sign in to SkillTube";
    const p = document.createElement("p");
    p.textContent = signedOut
      ? "Your session ended. Sign in with GitHub to continue."
      : invited
        ? "Sign in with GitHub, then enter the invite code to get a bonus listing slot. Your friend is rewarded too."
        : "Browse public listings and developers without an account.";
    const authError = document.createElement("div");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = "Sign in with GitHub";
    button.addEventListener(
      "click",
      /* Handle the click event. */
      async () => {
        button.disabled = true;
        try {
          await signIn();
        } catch (error) {
          showError(authError, error.code, error.arg);
        } finally {
          button.disabled = false;
        }
      },
    );
    if (routeParts(route)[0] === "home" && !signedOut) {
      await renderSignedOutHome({ h, p, authError, button });
    } else app.append(h, p, authError, button);
    return;
  }
  const gate = await gateSession(state.session);
  if (!gate.ok) {
    app.replaceChildren();
    showError(app, gate.code || "ACCOUNT_NOT_READY", gate.arg);
    return;
  }
  const accepted = await ageGate(app, render, state.session?.user?.id);
  if (!accepted) return;
  let account;
  try {
    account = await call("me_state");
    if (adminLink) adminLink.hidden = account?.is_admin !== true;
  } catch (error) {
    app.replaceChildren();
    showError(app, error.code, error.arg);
    return;
  }
  state.profile = account;
  paintProfile(account, state.session);
  if (drawerSignOut) drawerSignOut.hidden = false;
  renderedUserId = state.session?.user?.id || null;
  const profileMenu = document.querySelector("#profile-menu");
  if (profileMenu) {
    profileMenu.replaceChildren();
    for (const [label, href] of [["Dashboard","#/dashboard"],["My listings","#/my-skills"],["Invite","#/invite"],["Settings","#/settings"]]) {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = label;
    link.setAttribute("role","menuitem");
    profileMenu.append(link);
    }
    const signOutButton = document.createElement("button");
    signOutButton.type = "button";
    signOutButton.textContent = "Sign out";
    signOutButton.setAttribute("role","menuitem");
    signOutButton.addEventListener("click", () => signOut().catch(() => {}));
    profileMenu.append(signOutButton);
  }
  if (!account?.country) {
    renderCountryPicker(
      app,
      /* Re-render after the user saves their country. */
      () => render(),
    );
    return;
  }
  // Back from a "Reconnect GitHub" sign-in: return to the page that asked for it.
  const returnTo = takeReturnTo();
  if (returnTo && returnTo.replace(/^#\/?/, "") !== route) {
    location.hash = returnTo;
    return;
  }
  app.replaceChildren();
  renderBreadcrumb(route);
  renderTopicChips();
  refreshNotificationDots();
  try {
    await loadPage(route, app);
  } catch (error) {
    showError(app, error.code || "SERVER_ERROR", error.arg);
  }
  // A later visit (not the first one) may offer report notifications; it never blocks the page.
  import("./components/push-prompt.js").then((m) => m.maybeAskForPush()).catch(() => {});
}

// The phone menu has no avatar menu, so it carries its own Sign out row.
document.querySelector("#drawer-signout")?.addEventListener("click", () => signOut().catch(() => {}));

window.addEventListener(
  "hashchange",
  /* Handle the hashchange event. */
  () => {
    const route = hashRoute();
    renderBreadcrumb(route);
    renderTopicChips();
    syncSearchBox();
    if (!isDesktop()) setMenuOpen(false);
    render();
  },
);
onAuthChange(
  /* Respond to the authentication state change. */
  (event, session) => {
    if (event === "SIGNED_OUT") {
      sessionStorage.removeItem("skilltube.github_token");
      state.session = null;
      renderedUserId = null;
      try { sessionStorage.removeItem("skilltube.publish.draft"); } catch {}
      setTimeout(
        /* Run the follow-up action after the delay. */
        () => render({ signedOut: true }),
        0,
      );
      return;
    }
    if (event === "TOKEN_REFRESHED" && session) {
      state.session = session;
      if (session.provider_token)
        sessionStorage.setItem(
          "skilltube.github_token",
          session.provider_token,
        );
    }
    if (event === "SIGNED_IN" && session?.user?.id && (session.user.id === renderedUserId || (rendering && session.user.id === state.session?.user?.id))) {
      state.session = session;
      if (session.provider_token)
        sessionStorage.setItem("skilltube.github_token", session.provider_token);
      return;
    }
    if (event === "SIGNED_IN")
      setTimeout(
        /* Run the follow-up action after the delay. */
        () => render(),
        0,
      );
  },
);
renderBreadcrumb(hashRoute());
renderTopicChips();
syncSearchBox();
render();