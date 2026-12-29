// Comparison table: one column per study, rows grouped by H, O, C and E.
// Every entry is a button that opens its source.

import { el, shortName, studyTag, verdict, verdictIcon } from "./dom.js";
import { DESIGNS, DIMENSIONS, METRICS, entries, matchesFilters, openAt } from "./evidence.js";
import { state, subscribe, update } from "./state.js";

// Groups shown in the table. The source panel also lists the remaining ones.
const ROWS = {
  H: ["Hypothesis as used", "Claims tested", "Part of the hierarchy tested", "How the authors read it"],
  O: ["Compared", "Measured", "Not measured", "Sampling"],
  C: ["Invader", "Native species compared", "Sites", "Habitat", "Time since invasion", "Other conditions"],
  E: ["Results", "Limitations"],
};

const DIRECTIONS = { supports: "Supports", questions: "Questions", neutral: "Neutral" };

export function initMatrix(studies, differences) {
  const container = document.getElementById("matrix");
  const status = el("span", { class: "filter-status", role: "status" });
  initFilters(status);

  /** Entry label in the table: measures by name, long species lists by count. */
  function shortText(study, entry) {
    if (entry.group === "Native species compared" && study.C.natives.length > 5) return `${study.C.natives.length} native fish species`;
    return entry.label || entry.text;
  }

  function entryButton(study, entry, highlighted) {
    const dimmed = state.direction && entry.direction && entry.direction !== state.direction;
    return el("li", {},
      el("button", {
        type: "button",
        class: `entry${highlighted.has(entry.path) ? " highlighted" : ""}${dimmed ? " dimmed" : ""}`,
        "data-path": entry.path,
        onclick: () => update(openAt(entry.path)),
      }, entry.direction ? verdictIcon(entry.direction) : null, el("span", {}, shortText(study, entry))));
  }

  function cell(study, content) {
    return el("td", { class: matchesFilters(study, state) ? null : "dimmed", "data-study": study.id },
      el("span", { class: "cell-study", "aria-hidden": "true" }, studyTag(study)), content);
  }

  function dimensionRows(dim, highlighted) {
    const { name, question } = DIMENSIONS[dim];
    const byStudy = new Map(studies.map((s) => [s.id, entries(s, dim)]));
    const rows = [
      el("tr", { class: "dimension" },
        el("th", { colspan: studies.length + 1, scope: "colgroup" }, el("span", { class: "letter" }, dim), `${name} `, el("span", { class: "muted" }, question))),
    ];
    if (dim === "E") {
      rows.push(el("tr", {}, el("th", { scope: "row" }, "Overall, my reading"),
        studies.map((s) => cell(s, el("div", { class: "overall" }, verdict(s.E.our_classification), el("p", {}, s.E.rationale))))));
    }
    for (const group of ROWS[dim]) {
      rows.push(el("tr", {}, el("th", { scope: "row" }, group),
        studies.map((s) => cell(s, el("ul", { class: "entries" },
          byStudy.get(s.id).filter((e) => e.group === group).map((e) => entryButton(s, e, highlighted)))))));
    }
    rows.push(el("tr", { class: "more" }, el("th", { scope: "row" }, el("span", { class: "visually-hidden" }, "All sources")),
      studies.map((s) => cell(s, el("button", { type: "button", class: "link", onclick: () => update({ study: s.id, dim, field: null }) },
        `All ${byStudy.get(s.id).length} sourced entries`)))));
    return el("tbody", {}, rows);
  }

  function draw() {
    const difference = differences.find((d) => d.id === state.diff);
    const highlighted = new Set(difference?.fields);
    const matching = studies.filter((s) => matchesFilters(s, state));
    status.textContent = state.design || state.metric ? `${matching.length} of ${studies.length} studies match` : "";
    container.replaceChildren(
      difference
        ? el("p", { class: "highlight-note" }, `Highlighted: “${difference.aspect}” `,
          el("button", { type: "button", class: "link", onclick: () => update({ diff: null }) }, "Clear"))
        : "",
      el("table", {},
        el("thead", {}, el("tr", {}, el("td", {}),
          studies.map((s) => el("th", { scope: "col", class: matchesFilters(s, state) ? null : "dimmed" },
            studyTag(s),
            el("span", { class: "study-subject" }, s.short_label.split(" — ")[1]),
            el("a", { href: `https://doi.org/${s.citation.doi}`, target: "_blank", rel: "noopener", "aria-label": `Open ${shortName(s)} at the publisher` }, "Open paper"))))),
        Object.keys(DIMENSIONS).map((dim) => dimensionRows(dim, highlighted))));
  }

  subscribe(draw);
}

function initFilters(status) {
  const select = (key, label, options) =>
    el("label", {}, label,
      el("select", { id: `filter-${key}`, onchange: (event) => update({ [key]: event.target.value }) },
        el("option", { value: "" }, "Any"),
        Object.entries(options).map(([value, text]) => el("option", { value }, text))));
  const metricLabels = Object.fromEntries(Object.entries(METRICS).map(([key, m]) => [key, m.label]));
  const clear = el("button", {
    type: "button",
    onclick: () => {
      document.querySelectorAll("#filters select").forEach((s) => { s.value = ""; });
      update({ design: "", metric: "", direction: "" });
    },
  }, "Clear filters");
  document.getElementById("filters").append(
    select("design", "Comparison", DESIGNS),
    select("metric", "Measure", metricLabels),
    select("direction", "Result", DIRECTIONS),
    clear, status);
  subscribe(() => { clear.hidden = !(state.design || state.metric || state.direction); });
}
