// Study sites: a Leaflet map for sites with coordinates and a list of all sites.
/* global L */

import { el, studyTag } from "./dom.js";
import { openAt } from "./evidence.js";
import { update } from "./state.js";

export function initMap(studies) {
  const list = document.getElementById("site-list");
  const container = document.getElementById("map");
  const sites = studies.flatMap((study) => study.C.locations.map((site, i) => ({ ...site, study, path: `${study.id}.C.locations[${i}]` })));

  list.append(
    ...studies.map((study) => el("div", {}, el("h3", {}, studyTag(study)),
      el("ul", { class: "entries" }, sites.filter((s) => s.study === study).map((site) =>
        el("li", {}, el("button", { type: "button", class: "entry", onclick: () => update(openAt(site.path)) },
          el("span", {}, `${site.name} (${site.role})`, site.lat === null ? el("span", { class: "muted" }, " Not mapped: no usable coordinates in the paper") : ""))))))),
    el("p", { class: "footnote" }, `The map shows the ${sites.filter((s) => s.lat !== null).length} sites with usable coordinates in the papers.`));

  if (!window.L) { // library blocked or offline: the list still works
    container.replaceChildren(el("p", { class: "notice" }, "The map could not be loaded. All sites are listed here."));
    return;
  }
  const map = L.map(container, { scrollWheelZoom: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18, attribution: "© <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors",
  }).addTo(map);
  const mapped = sites.filter((site) => site.lat !== null);
  for (const site of mapped) {
    const color = getComputedStyle(document.documentElement).getPropertyValue(`--${site.study.id}`).trim();
    L.circleMarker([site.lat, site.lon], { radius: 8, weight: 2, color: "#ffffff", fillColor: color, fillOpacity: 1 })
      .bindTooltip(el("span", {}, studyTag(site.study), el("br"), `${site.name} (${site.role})`))
      .on("click", () => update(openAt(site.path)))
      .addTo(map);
  }
  map.fitBounds(mapped.map((site) => [site.lat, site.lon]), { padding: [40, 40] });
}
