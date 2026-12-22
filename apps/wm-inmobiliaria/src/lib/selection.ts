import { useSyncExternalStore } from "react";
import { findProperty, readIds } from "./catalog";

const savedKey = "clave.favoritos.v1";
const compareKey = "clave.comparar.v1";
type State = { saved: string[]; compare: string[]; note: string; undo?: string };
const empty: State = { saved: [], compare: [], note: "" };
let state = empty;
let initialized = false;
let timer: number | undefined;
const listeners = new Set<() => void>();

function update(values: Partial<State>) {
  state = { ...state, ...values };
  listeners.forEach(fn => fn());
}
function load() {
  if (initialized) return;
  initialized = true;
  try { state = { ...state, saved: readIds(localStorage.getItem(savedKey)) }; } catch { /* Private mode */ }
  try { state = { ...state, compare: readIds(sessionStorage.getItem(compareKey), 3) }; } catch { /* Memory only */ }
}
function sync(e: StorageEvent) {
  if (e.key === savedKey || e.key === null) {
    try { update({ saved: readIds(localStorage.getItem(savedKey)), undo: undefined }); } catch { /* Keep memory */ }
  }
}
function subscribe(fn: () => void) {
  load();
  if (!listeners.size) window.addEventListener("storage", sync);
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) window.removeEventListener("storage", sync);
  };
}
export const useSelection = () => useSyncExternalStore(subscribe, () => state, () => empty);

function announce(note: string, undo?: string) {
  clearTimeout(timer);
  update({ note, undo });
  timer = window.setTimeout(() => update({ note: "", undo: undefined }), 3600);
}
function toggle(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter(key => key !== id) : [...ids, id];
}
export function save(id: string) {
  if (!findProperty(id)) return;
  load();
  const saved = toggle(state.saved, id);
  let note = saved.includes(id) ? "Propiedad guardada" : "Propiedad eliminada de favoritos";
  try { localStorage.setItem(savedKey, JSON.stringify(saved)); } catch { note += " en esta página"; }
  update({ saved });
  announce(note, id);
}
export function compare(id: string) {
  if (!findProperty(id)) return;
  load();
  const next = toggle(state.compare, id);
  if (next.length > 3) return announce("Se pueden comparar hasta tres propiedades. Quita una para agregar otra.");
  try { sessionStorage.setItem(compareKey, JSON.stringify(next)); } catch { /* In-memory across ClientRouter swaps */ }
  update({ compare: next });
  announce("");
}
