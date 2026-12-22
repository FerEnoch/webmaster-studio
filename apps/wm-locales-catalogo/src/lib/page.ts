/** Native document navigation, including restoration from the back/forward cache. */
export function onPage(setup: (signal: AbortSignal) => void) {
  function mount() {
    const controller = new AbortController();
    setup(controller.signal);
    window.addEventListener("pagehide", () => controller.abort(), { once: true });
  }
  mount();
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) mount();
  });
}
