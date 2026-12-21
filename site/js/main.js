// Loads the data and starts each view.

import { el, studyTag } from "./dom.js";
import { initDifferences } from "./differences.js";
import { initDrawer } from "./drawer.js";
import { initHierarchy } from "./hierarchy.js";
import { initMap } from "./map.js";
import { initMatrix } from "./matrix.js";
import { readUrl, state, update } from "./state.js";

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

function initGuide() {
  const guide = document.getElementById("guide");
  const key = "erh-guide-closed";
  let closed = false;
  try { closed = localStorage.getItem(key) === "yes"; } catch { /* storage blocked: show the guide */ }
  guide.hidden = closed;
  document.getElementById("guide-close").addEventListener("click", () => {
    guide.hidden = true;
    try { localStorage.setItem(key, "yes"); } catch { /* not remembered */ }
  });
}

function initFooter(studies) {
  document.getElementById("references").append(...studies.map((study) => {
    const c = study.citation;
    return el("li", {}, studyTag(study), ` ${c.authors} (${c.year}). ${c.title}. `, el("cite", {}, c.journal), ` ${c.volume}: ${c.pages}. `,
      el("a", { href: `https://doi.org/${c.doi}`, target: "_blank", rel: "noopener" }, `doi.org/${c.doi}`), c.open_access ? ` (open access, ${c.license})` : "");
  }));
  const checked = studies.every((study) => study.verified);
  document.getElementById("verification").textContent =
    "The entries were extracted with AI assistance. A script confirmed that every quote appears on the cited page. " +
    (checked ? "A person then checked every entry against the papers." : "A person’s check of every entry against the papers is still in progress.");
}

try {
  const [data, hierarchy] = await Promise.all([loadJson("./data/extractions.json"), loadJson("./data/erh_hierarchy.json")]);
  document.getElementById("definition").textContent = data.hypothesis.definition;
  initGuide();
  initHierarchy(hierarchy, data.studies);
  initMatrix(data.studies, data.differences);
  initDifferences(data.studies, data.differences);
  initDrawer(data.studies);
  initFooter(data.studies);
  initMap(data.studies);
  readUrl(); // first draw
  window.addEventListener("hashchange", readUrl);
  if (state.diff) document.getElementById(`difference-${state.diff}`)?.scrollIntoView();
} catch (error) {
  console.error(error);
  const box = document.getElementById("load-error");
  box.textContent = "The comparison could not be loaded. Reload the page. If you opened the file directly, start a local server as described in the README.";
  box.hidden = false;
}
