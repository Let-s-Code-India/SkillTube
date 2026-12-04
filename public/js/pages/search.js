/*
 * Purpose: Render the search page and coordinate its UI actions.
 * Called by: public/js/app.js for the search route.
 * Security: Treat route parameters and backend values as untrusted; backend authorization remains authoritative.
 */
import { call } from "../api.js";
import { showError } from "../errors.js";
import { listingCard } from "../components/cards.js";

// Return a copy of the listings in the chosen order.
function sortItems(items, order) {
  const list = [...items];
  if (order === "stars") list.sort((a, b) => (b.stars || 0) - (a.stars || 0));
  if (order === "new") {
    list.sort(
      (a, b) =>
        Date.parse(b.updated_at || b.created_at || 0) -
        Date.parse(a.updated_at || a.created_at || 0),
    );
  }
  return list;
}

// Render the search route into its container. The only search box is the one in the top bar;
// this page reads its query from the address (#/search?q=...) and shows the results.
export async function render(app) {
  const query = (new URLSearchParams(location.hash.split("?")[1] || "").get("q") || "").trim();

  const head = document.createElement("div");
  head.className = "search-head";
  const titleBox = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = query ? `Results for “${query}”` : "Newest listings";
  const count = document.createElement("p");
  count.className = "result-count";
  count.setAttribute("aria-live", "polite");
  count.textContent = "Searching…";
  titleBox.append(title, count);

  const sortLabel = document.createElement("label");
  sortLabel.className = "search-sort";
  sortLabel.append(document.createTextNode("Sort by"));
  const sort = document.createElement("select");
  for (const [value, label] of [
    ["relevant", "Most relevant"],
    ["new", "Newest"],
    ["stars", "Most starred"],
  ]) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    sort.append(option);
  }
  sortLabel.append(sort);
  sortLabel.hidden = true;
  head.append(titleBox, sortLabel);

  const results = document.createElement("div");
  results.className = "listing-grid";
  const loading = document.createElement("div");
  loading.className = "skeleton";
  loading.setAttribute("aria-label", "Searching");
  results.append(loading);
  app.append(head, results);

  let items = [];
  // Draw the loaded listings in the chosen order.
  const paint = () => {
    results.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "mut";
      empty.textContent = "No listings matched your search.";
      results.append(empty);
      return;
    }
    for (const skill of sortItems(items, sort.value)) results.append(listingCard(skill));
  };
  sort.addEventListener("change", paint);

  try {
    const result = await call("public_search", { p_q: query, p_page: 0 });
    results.replaceChildren();
    if (result?.kind === "developer") {
      const developer = result.developer;
      const skills = developer?.skills || [];
      count.textContent = `${skills.length} ${skills.length === 1 ? "result" : "results"}`;
      if (!developer) {
        const empty = document.createElement("p");
        empty.className = "mut";
        empty.textContent = "No developer matched that username.";
        results.append(empty);
      } else {
        const heading = document.createElement("h2");
        heading.textContent = `@${developer.username}`;
        const link = document.createElement("a");
        link.href = `#/dev/${encodeURIComponent(developer.username)}`;
        link.textContent = "Open developer channel";
        results.append(heading, link);
        for (const skill of skills) results.append(listingCard(skill));
      }
      return;
    }
    items = result?.items || [];
    count.textContent = `${items.length} ${items.length === 1 ? "result" : "results"}`;
    sortLabel.hidden = items.length < 2;
    paint();
  } catch (error) {
    results.replaceChildren();
    count.textContent = "";
    showError(results, error.code, error.arg);
  }
}
