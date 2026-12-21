// Turns a study record into a flat list of sourced entries per H-O-C-E part.
// The comparison table and the source panel both read from this list.

export const DIMENSIONS = {
  H: { name: "Hypothesis", question: "What does the study claim?" },
  O: { name: "Operationalization", question: "How is it tested?" },
  C: { name: "Context", question: "Which conditions matter?" },
  E: { name: "Evidence", question: "What was found?" },
};

export const DESIGNS = {
  biogeographic: "Native vs invaded range",
  community: "Invader vs native species",
  temporal: "Change over time",
};

export const METRICS = {
  richness: { label: "Number of parasite species", pattern: /richness|retained/i },
  prevalence: { label: "Prevalence", pattern: /prevalence/i },
  abundance: { label: "Abundance", pattern: /abundance/i },
  condition: { label: "Body condition", pattern: /condition/i },
};

/** Entries of one study and part: {group, path, label, text, quote, loc, …}. */
export function entries(study, dim) {
  const part = study[dim];
  const list = [];
  // `source` carries quote and loc; `path` is the address used in links.
  const add = (group, key, source, text, extra = {}) =>
    list.push({ group, path: `${study.id}.${key}`, text, quote: source.quote, loc: source.loc, ...extra });
  const addAll = (group, key, items, text, extra = () => ({})) =>
    (items || []).forEach((item, i) => add(group, `${dim}.${key}[${i}]`, item, text(item), extra(item)));

  if (dim === "H") {
    add("Hypothesis as used", "H.framing", part.framing, part.statement);
    addAll("Claims tested", "tested_claims", part.tested_claims, (d) => d.claim);
    add("Part of the hierarchy tested", "hoh_node", study.hoh_node, study.hoh_node.justification);
    if (part.interpretation) add("How the authors read it", "H.interpretation", part.interpretation, part.interpretation.text);
  }
  if (dim === "O") {
    addAll("Compared", "comparisons", part.comparisons, (d) => d.text);
    addAll("Measured", "response_variables", part.response_variables, (d) => d.definition,
      (d) => ({ label: d.name, unit: d.unit }));
    addAll("Not measured", "not_measured", part.not_measured, (d) => d.text);
    addAll("Sampling", "sampling", part.sampling, (d) => d.text);
    addAll("Statistics", "statistics", part.statistics, (d) => d.text);
  }
  if (dim === "C") {
    const sources = part.species_sources;
    add("Invader", "C.species_sources.invaders", sources.invaders, part.invaders.join(", "));
    add("Native species compared", "C.species_sources.natives", sources.natives, part.natives.join(", "));
    add("Enemies", "C.species_sources.enemies", sources.enemies, part.enemies);
    addAll("Sites", "locations", part.locations, (d) => `${d.name} (${d.role})`);
    add("Habitat", "C.habitat", part.habitat, part.habitat.text);
    const time = part.time_since_invasion;
    add("Time since invasion", "C.time_since_invasion", time, time.not_reported ? "Not reported in the paper." : time.text);
    addAll("Other conditions", "conditions", part.conditions, (d) => d.factor);
  }
  if (dim === "E") {
    add("Authors’ verdict", "E.author_verdict", part.author_verdict, "In the authors’ words:");
    addAll("Results", "key_results", part.key_results, (d) => d.finding,
      (d) => ({ label: d.label, stat: d.stat, direction: d.direction, data: d.data }));
    addAll("Limitations", "limitations", part.limitations, (d) => d.text);
  }
  return list;
}

/** Which part a path belongs to, e.g. "sheath2015.O.sampling[0]" -> "O". */
export function dimensionOf(path) {
  const key = path.split(".")[1];
  return key in DIMENSIONS ? key : "H"; // hoh_node is shown under Hypothesis
}

/** State changes that open the source panel at a path. */
export function openAt(path) {
  return { study: path.split(".")[0], dim: dimensionOf(path), field: path };
}

export function matchesFilters(study, { design, metric }) {
  const designOk = !design || study.O.design.includes(design);
  const metricOk = !metric || study.O.response_variables.some((d) => METRICS[metric].pattern.test(d.name));
  return designOk && metricOk;
}
