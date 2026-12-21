// Source panel: quotes and locations for one study and one H-O-C-E part.

import { el, formatLoc, shortName, studyTag, verdict } from "./dom.js";
import { DIMENSIONS, entries } from "./evidence.js";
import { state, subscribe, update } from "./state.js";

export function initDrawer(studies) {
  const dialog = document.getElementById("drawer");
  const close = () => update({ study: null, dim: null, field: null });
  dialog.addEventListener("close", () => { if (state.study) close(); });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); }); // click outside

  function draw() {
    const study = studies.find((s) => s.id === state.study);
    if (!study || !(state.dim in DIMENSIONS)) {
      if (dialog.open) dialog.close();
      return;
    }
    const list = entries(study, state.dim);
    const groups = [...new Set(list.map((entry) => entry.group))];
    dialog.replaceChildren(
      el("div", { class: "drawer-head" },
        el("h2", { id: "drawer-title" }, studyTag(study), ` ${DIMENSIONS[state.dim].name}`),
        el("button", { type: "button", onclick: () => dialog.close() }, "Close")),
      el("div", { class: "segmented", role: "group", "aria-label": "Study" }, studies.map((s) =>
        el("button", { type: "button", "aria-pressed": String(s.id === study.id), onclick: () => update({ study: s.id, field: null }) }, shortName(s)))),
      el("div", { class: "segmented", role: "group", "aria-label": "Part" }, Object.entries(DIMENSIONS).map(([dim, d]) =>
        el("button", { type: "button", "aria-pressed": String(dim === state.dim), onclick: () => update({ dim, field: null }) }, d.name))),
      ...groups.map((group) => el("section", {}, el("h3", {}, group),
        list.filter((entry) => entry.group === group).map((entry) => source(study, entry)))),
      ...(study.notes?.length ? [el("details", {}, el("summary", {}, "Notes on this record"), el("ul", {}, study.notes.map((n) => el("li", {}, n))))] : []));
    if (!dialog.open) dialog.showModal();
    const selected = dialog.querySelector(".source.selected");
    if (selected) selected.scrollIntoView({ block: "center" });
    else dialog.scrollTop = 0;
  }

  subscribe(draw);
}

function source(study, entry) {
  return el("article", { class: `source${entry.path === state.field ? " selected" : ""}` },
    entry.label ? el("h4", {}, entry.label) : null,
    entry.direction ? el("p", {}, verdict(entry.direction)) : null,
    el("p", {}, entry.text),
    entry.unit ? el("p", { class: "muted" }, `Unit: ${entry.unit}`) : null,
    entry.stat ? el("p", { class: "stat" }, entry.stat) : null,
    entry.data ? dataTable(entry.data) : null,
    entry.quote ? el("blockquote", {}, `“${entry.quote}”`) : null,
    entry.loc ? el("p", { class: "source-loc" }, formatLoc(entry.loc), " ", paperLink(study, entry.loc), " ", copyButton(entry)) : null);
}

/** Open-access papers open at the cited page; others go to the DOI. */
function paperLink(study, loc) {
  const { doi, open_access: openAccess } = study.citation;
  const href = openAccess
    ? `https://link.springer.com/content/pdf/${doi}.pdf#page=${loc.page - study.pdf.first_printed_page + 1}`
    : `https://doi.org/${doi}`;
  return el("a", { href, target: "_blank", rel: "noopener" }, openAccess ? "Open PDF at this page" : "Open paper (DOI)");
}

function copyButton(entry) {
  return el("button", {
    type: "button", class: "link",
    onclick: async (event) => {
      const button = event.currentTarget;
      const [study] = entry.path.split(".");
      const params = new URLSearchParams({ study, dim: state.dim, field: entry.path });
      const url = `${location.origin}${location.pathname}#${params}`;
      try {
        await navigator.clipboard.writeText(url);
        button.textContent = "Link copied";
      } catch {
        window.prompt("Copy this link:", url); // clipboard blocked by the browser
      }
    },
  }, "Copy link");
}

function dataTable(rows) {
  const columns = Object.keys(rows[0]);
  const heading = (key) => (key === "sem" ? "SEM" : (key[0].toUpperCase() + key.slice(1)).replaceAll("_", " "));
  return el("table", { class: "data" },
    el("thead", {}, el("tr", {}, columns.map((c) => el("th", { scope: "col" }, heading(c))))),
    el("tbody", {}, rows.map((row) => el("tr", {}, columns.map((c) => el("td", { class: typeof row[c] === "number" ? "number" : null }, String(row[c])))))));
}
