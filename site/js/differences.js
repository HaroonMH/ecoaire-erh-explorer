// Differences between the studies, labelled as meaning or measurement.

import { el, formatLoc, studyTag } from "./dom.js";
import { dimensionOf, entries, openAt } from "./evidence.js";
import { state, subscribe, update } from "./state.js";

const CLASSES = { "": "All", meaning: "Meaning", measurement: "Measurement" };

export function initDifferences(studies, differences) {
  const filter = document.getElementById("difference-filter");
  const list = document.getElementById("difference-list");
  let shown = "";

  /** Links to the extracted values behind one study's side of a difference. */
  function sources(difference, study) {
    return difference.fields.filter((path) => path.startsWith(`${study.id}.`)).map((path) => {
      const entry = entries(study, dimensionOf(path)).find((e) => e.path === path);
      const label = entry.loc ? `p. ${entry.loc.page}` : "Not reported";
      return el("button", {
        type: "button", class: "link", title: entry.loc ? `${entry.group}: ${formatLoc(entry.loc)}` : entry.group,
        onclick: () => update(openAt(path)),
      }, label);
    });
  }

  function card(difference) {
    const active = state.diff === difference.id;
    return el("article", { class: `difference${active ? " highlighted" : ""}`, id: `difference-${difference.id}` },
      el("header", {},
        el("h3", {}, difference.aspect),
        el("span", { class: `class-tag ${difference.class}` }, CLASSES[difference.class])),
      el("dl", {}, studies.map((study) => el("div", {},
        el("dt", {}, studyTag(study)),
        el("dd", {}, difference.values[study.id], el("span", { class: "source-links" }, sources(difference, study)))))),
      el("p", {}, el("strong", {}, `Why ${difference.class}: `), difference.rationale),
      difference.caveat ? el("p", { class: "muted" }, difference.caveat) : null,
      el("button", {
        type: "button",
        onclick: () => {
          update({ diff: active ? null : difference.id });
          if (!active) document.querySelector("#matrix .highlighted")?.scrollIntoView({ block: "center" });
        },
      }, active ? "Remove highlight" : "Show in comparison table"));
  }

  function draw() {
    const count = (key) => differences.filter((d) => !key || d.class === key).length;
    filter.replaceChildren(...Object.entries(CLASSES).map(([key, label]) =>
      el("button", { type: "button", "aria-pressed": String(shown === key), onclick: () => { shown = key; draw(); } }, `${label} (${count(key)})`)));
    list.replaceChildren(...differences.filter((d) => !shown || d.class === shown).map(card));
  }

  subscribe(draw);
}
