import { useSyncExternalStore } from "react";
import { key, toggleIds, validIds, type List } from "./selection";

// Shared dependency of every island. An island entry can also load as a versioned import during HMR.
const initial = { saved: [] as string[], compare: [] as string[], temporary: false, message: "" };
let state = initial;
const listeners = new Set<() => void>();

function publish(next: typeof state) {
  state = next;
  listeners.forEach((listener) => listener());
}

function reload() {
  if (state.temporary) return;
  try {
    const read = (list: List) => validIds(localStorage.getItem(key(list)), list);
    publish({ ...state, saved: read("saved"), compare: read("compare") });
  } catch {
    publish({ ...state, temporary: true });
  }
}

function subscribe(listener: () => void) {
  if (!listeners.size) {
    reload();
    window.addEventListener("storage", reload);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", reload);
  };
}

export const useSelection = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );

export function toggle(list: List, id: string) {
  const ids = toggleIds(state[list], list, id);
  if (ids === state[list]) {
    publish({ ...state, message: "El límite es de tres vehículos. Quita uno para agregar otro." });
    return;
  }
  let temporary = state.temporary;
  if (!temporary) {
    try {
      localStorage.setItem(key(list), JSON.stringify(ids));
    } catch {
      temporary = true;
    }
  }
  publish({ ...state, [list]: ids, temporary, message: "" });
}
