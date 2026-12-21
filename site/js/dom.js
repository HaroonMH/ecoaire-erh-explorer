// Small helpers for building page elements. Text is always inserted as text,
// never as HTML.

/** el("button", {class: "x", onclick: fn}, "label", childNode) */
export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== ""));
  return node;
}

const VERDICTS = {
  supports: ["✓", "Supports"], questions: ["✕", "Questions"], neutral: ["–", "Neutral"], mixed: ["±", "Mixed"],
  Supported: ["✓", "Supported"], Questioned: ["✕", "Questioned"], Undecided: ["–", "Undecided"],
};

/** Coloured symbol plus word, so colour is never the only cue. */
export function verdict(key) {
  const [symbol, label] = VERDICTS[key];
  return el("span", { class: "verdict" },
    el("span", { class: `verdict-icon ${key.toLowerCase()}`, "aria-hidden": "true" }, symbol), label);
}

/** Symbol only, for tight places; the word is in the tooltip and for screen readers. */
export function verdictIcon(key) {
  const [symbol, label] = VERDICTS[key];
  return el("span", { class: `verdict-icon ${key.toLowerCase()}`, role: "img", "aria-label": label, title: label }, symbol);
}

/** Coloured dot and short name of a study. */
export function studyTag(study) {
  return el("span", { class: "study-tag" }, el("span", { class: `dot ${study.id}` }), shortName(study));
}

export function shortName(study) {
  return study.short_label.split(" — ")[0];
}

/** "p. 282 · Results · Fig. 2e" */
export function formatLoc(loc) {
  return [`p. ${loc.page}`, loc.section, loc.figure, loc.table].filter(Boolean).join(" · ");
}
