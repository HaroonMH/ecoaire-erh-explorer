// Claim hierarchy: one row per (sub-)hypothesis with a bar of expert verdicts
// and the studies that test it. Selecting a row explains why they sit there.
/* global d3 */

import { el, studyTag, verdict, verdictIcon } from "./dom.js";
import { openAt } from "./evidence.js";
import { state, subscribe, update } from "./state.js";

const VERDICTS = ["Supported", "Undecided", "Questioned"]; // grey between green and red

export function initHierarchy(hierarchy, studies) {
  const root = d3.stratify().id((d) => d.id).parentId((d) => d.parent)(hierarchy.nodes);
  const nodes = root.descendants();
  const ordered = [];
  root.eachBefore((node) => ordered.push(node)); // parents directly above their children
  const width = d3.scaleLinear([0, d3.max(nodes, (d) => d.data.counts.total)], [0, 88]); // leaves room for the total

  document.getElementById("verdict-legend").append(...VERDICTS.map(verdict));
  const container = document.getElementById("hierarchy");
  const detail = document.getElementById("claim-detail");

  function row(node) {
    const { id, label, counts } = node.data;
    const tests = studies.filter((s) => s.hoh_node.id === id);
    const alsoTests = studies.filter((s) => s.hoh_node.secondary?.includes(id));
    const summary = VERDICTS.map((v) => `${counts[v]} ${v.toLowerCase()}`).join(", ");
    return el("button", {
      type: "button", class: "claim", style: `--depth:${node.depth}`,
      "aria-pressed": String(state.node === id),
      title: `${counts.total} publications: ${summary}`,
      onclick: () => update({ node: state.node === id ? null : id }),
    },
      el("span", { class: "claim-label" }, label,
        tests.length || alsoTests.length
          ? el("span", { class: "claim-studies" },
            tests.map(studyTag),
            alsoTests.map((s) => el("span", { class: "also" }, "also ", studyTag(s))))
          : null),
      el("span", { class: "claim-bar-row" },
        el("span", { class: "claim-bar", style: `width:${width(counts.total)}%`, role: "img", "aria-label": summary },
          VERDICTS.filter((v) => counts[v]).map((v) =>
            el("span", { class: `segment ${v.toLowerCase()}`, style: `flex-grow:${counts[v]}` }))),
        el("span", { class: "claim-total" }, String(counts.total))));
  }

  function studyDetail(study) {
    const main = hierarchy.nodes.find((n) => n.id === study.hoh_node.id);
    return el("article", { class: "claim-study" },
      el("h3", {}, studyTag(study)),
      el("p", { class: "muted" }, `Mainly tests: ${main.label}`),
      el("p", {}, study.hoh_node.justification, " ",
        el("button", { type: "button", class: "link", onclick: () => update(openAt(`${study.id}.hoh_node`)) }, "See source")),
      el("p", { class: "verdict-line" }, "Our reading: ", verdict(study.E.our_classification)),
      el("p", { class: "verdict-line" }, "Expert sheet: ",
        study.hik.rows.map((r) => el("span", { title: `Row ${r.excel_row}, code ${r.code}` },
          verdict(r.verdict), ` (${r.node.startsWith("ER.performance") ? "performance" : "release"}, row ${r.excel_row})`))));
  }

  function draw() {
    container.replaceChildren(...ordered.map(row));
    const node = hierarchy.nodes.find((n) => n.id === state.node);
    if (!node) {
      detail.replaceChildren(...studies.map(studyDetail));
      return;
    }
    const { counts } = node;
    const here = studies.filter((s) => node.id === "ER" || s.hoh_node.id === node.id || s.hoh_node.secondary?.includes(node.id));
    detail.replaceChildren(
      el("div", { class: "claim-summary" },
        el("h3", {}, node.label),
        el("p", { class: "claim-counts" }, VERDICTS.map((v) =>
          el("span", {}, verdictIcon(v), ` ${counts[v]} ${v.toLowerCase()}`)))),
      ...(here.length ? here.map(studyDetail) : [el("p", { class: "muted" }, "None of the three studies tests this claim separately.")]));
  }

  subscribe(draw);
}
