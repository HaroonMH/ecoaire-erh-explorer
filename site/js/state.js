// Shared selection state. Views subscribe and redraw; the URL hash mirrors the
// state, so every view can be linked to: #study=…&dim=…&field=… , #node=… , #diff=…

const URL_KEYS = ["study", "dim", "field", "node", "diff"];
const listeners = [];

export const state = {
  study: null, dim: null, field: null,   // open source in the drawer
  node: null,                            // selected claim in the hierarchy
  diff: null,                            // difference highlighted in the table
  design: "", metric: "", direction: "", // filters (not part of the URL)
};

export function subscribe(listener) {
  listeners.push(listener);
}

/** Merge changes into the state, update the URL and redraw all views. */
export function update(changes) {
  Object.assign(state, changes);
  const params = new URLSearchParams();
  for (const key of URL_KEYS) if (state[key]) params.set(key, state[key]);
  const hash = params.toString();
  if (hash) history.replaceState(null, "", `#${hash}`);
  else if (isStateHash()) history.replaceState(null, "", location.pathname + location.search);
  listeners.forEach((listener) => listener(state));
}

/** True for #study=…; false for plain section anchors such as #compare. */
function isStateHash() {
  return location.hash.includes("=");
}

/** Take the state from the URL and redraw. Section anchors leave the state as it is. */
export function readUrl() {
  if (!isStateHash()) {
    update({});
    return;
  }
  const params = new URLSearchParams(location.hash.slice(1));
  const next = {};
  for (const key of URL_KEYS) next[key] = params.get(key);
  update(next);
}
