import { savedIds } from "./products";

export function bindShell(signal: AbortSignal) {
  const header = document.querySelector<HTMLElement>("[data-wm-header]")!;
  const toggle = header.querySelector<HTMLButtonElement>("[data-nav-toggle]")!;
  const menu = header.querySelector<HTMLElement>("[data-wm-menu-panel]")!;
  const setOpen = (value: boolean) => {
    menu.dataset.open = String(value);
    toggle.setAttribute("aria-expanded", String(value));
  };
  setOpen(false);
  toggle.addEventListener("click", () => setOpen(menu.dataset.open !== "true"), { signal });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.dataset.open === "true") {
      setOpen(false);
      toggle.focus();
    }
  }, { signal });
  const dismiss = (event: Event) => {
    if (event.target instanceof Node && !header.contains(event.target)) setOpen(false);
  };
  document.addEventListener("pointerdown", dismiss, { signal });
  document.addEventListener("focusin", dismiss, { signal });
  matchMedia("(max-width: 899px)").addEventListener("change", () => setOpen(false), { signal });
  header.dataset.menuReady = "true";

  const board = document.querySelector<HTMLDialogElement>("#seleccion")!;
  const items = board.querySelector<HTMLElement>("[data-board-items]")!;
  const empty = board.querySelector<HTMLElement>("[data-board-empty]")!;
  const clear = board.querySelector<HTMLButtonElement>("[data-board-clear]")!;
  const close = board.querySelector<HTMLButtonElement>("[data-board-close]")!;
  const open = header.querySelector<HTMLButtonElement>("[data-board-open]")!;
  const count = open.querySelector<HTMLElement>("[data-board-count]")!;
  const key = "telar:guardadas";
  let saved: string[] = [];
  const volatile = () => {
    board.querySelector<HTMLElement>("[data-storage-notice]")!.textContent =
      "El almacenamiento está desactivado. Esta selección se pierde al cambiar de página.";
  };
  try { saved = savedIds(sessionStorage.getItem(key)); } catch { volatile(); }

  function sync() {
    count.textContent = String(saved.length);
    document.querySelectorAll<HTMLButtonElement>("[data-save]").forEach((button) => {
      const active = saved.includes(button.dataset.save!);
      button.setAttribute("aria-pressed", String(active));
      const label = button.querySelector("span");
      if (label) label.textContent = active ? "Prenda guardada" : "Guardar prenda";
    });
    if (!board.open) return;
    clear.hidden = !saved.length;
    empty.hidden = !!saved.length;
    items.replaceChildren();
    for (const id of saved) {
      const template = board.querySelector<HTMLTemplateElement>(`template[data-sample="${id}"]`)!;
      items.append(template.content.cloneNode(true));
    }
  }
  function update(ids: string[]) {
    saved = savedIds(JSON.stringify(ids));
    try {
      if (saved.length) sessionStorage.setItem(key, JSON.stringify(saved));
      else sessionStorage.removeItem(key);
    } catch { volatile(); }
    sync();
  }
  sync();
  document.querySelectorAll("[data-board-open]").forEach((trigger) => trigger.addEventListener("click", () => {
    setOpen(false);
    board.showModal();
    sync();
  }, { signal }));
  close.addEventListener("click", () => board.close(), { signal });
  board.addEventListener("click", (event) => {
    if (event.target === board && event.clientX < board.getBoundingClientRect().left) board.close();
  }, { signal });
  clear.addEventListener("click", () => { update([]); close.focus(); }, { signal });
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest<HTMLButtonElement>("[data-save], [data-remove]");
    if (!control) return;
    const id = control.dataset.save ?? control.dataset.remove!;
    const index = saved.indexOf(id);
    update(index < 0 ? [...saved, id] : saved.filter((other) => other !== id));
    if (board.open) {
      const remaining = items.querySelectorAll<HTMLButtonElement>("[data-remove]");
      (remaining[Math.min(index, remaining.length - 1)] ?? close).focus();
    }
  }, { signal });
  signal.addEventListener("abort", () => { board.close(); setOpen(false); }, { once: true });
}
