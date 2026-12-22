export function setupPage() {
  const controller = new AbortController();
  const { signal } = controller;
  const header = document.querySelector<HTMLElement>("[data-wm-header]")!;
  const toggle = header.querySelector<HTMLButtonElement>("[data-nav-toggle]")!;
  const panel = document.querySelector<HTMLElement>("[data-wm-menu-panel]")!;
  // The shared footer ships with a deliverable email domain in its example.
  const email = document.querySelector<HTMLInputElement>("[data-wm-baja-form] [name=email]");
  if (email) email.placeholder = "nombre@ejemplo.invalid";
  const update = () => header.classList.toggle("scrolled", window.scrollY > 24);
  update();
  window.addEventListener("scroll", update, { signal, passive: true });
  const active = header.querySelector("a[aria-current]")?.getAttribute("href");
  panel.querySelectorAll("nav a").forEach(link => {
    if (link.getAttribute("href") === active) link.setAttribute("aria-current", "page");
  });
  const close = () => {
    panel.dataset.open = "false";
    toggle.setAttribute("aria-expanded", "false");
    document.documentElement.style.overflow = "";
  };
  const menuLinks = panel.querySelectorAll<HTMLAnchorElement>("a[href]");
  const lastLink = menuLinks[menuLinks.length - 1];
  document.addEventListener("keydown", event => {
    if (panel.dataset.open !== "true") return;
    if (event.key === "Escape") {
      close();
      toggle.focus();
    }
    // The panel covers the page. Keep Tab on the panel and its close button.
    if (event.key === "Tab" && event.target === (event.shiftKey ? toggle : lastLink)) {
      event.preventDefault();
      (event.shiftKey ? lastLink : toggle).focus();
    }
  }, { signal });
  panel.addEventListener("click", event => {
    if ((event.target as Element).closest("a")) close();
  }, { signal });
  matchMedia("(min-width: 960px)").addEventListener("change", close, { signal });

  const wash = document.querySelector<HTMLElement>(".wash");
  if (wash) {
    import("./wash").then(({ setupWash }) => {
      if (!signal.aborted) setupWash(wash, signal);
    });
    import("./motion").then(({ animateHome }) => {
      if (!signal.aborted) animateHome(signal);
    });
  }
  return () => {
    close();
    controller.abort();
  };
}
