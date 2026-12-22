const committed = new WeakSet<Element>();
const pendingUnmount = new WeakSet<Element>();

/** Called by the React commit, not by Astro's earlier `astro:hydrate` notification. */
export function markIslandCommitted(root: HTMLElement | null) {
  const island = root?.parentElement;
  if (island?.localName !== "astro-island") return;
  committed.add(island);
  if (pendingUnmount.delete(island)) {
    // Calling React's synchronous unmount during its commit is also unsafe.
    queueMicrotask(() => {
      if (!island.isConnected) island.dispatchEvent(new CustomEvent("astro:unmount"));
    });
  }
}

export function coordinateIslandUnmounts() {
  for (const root of document.querySelectorAll("astro-island > [data-gg-hydration-root]")) {
    const island = root.parentElement!;
    if (!committed.has(island)) {
      island.addEventListener("astro:unmount", deferPendingUnmount, { capture: true, once: true });
    }
  }
}

function deferPendingUnmount(event: Event) {
  const island = event.currentTarget as HTMLElement;
  if (island.isConnected || island.hasAttribute("ssr") || committed.has(island)) return;

  // Astro removes [ssr] after starting the React transition, before the first
  // commit. Unmounting then forces a synchronous update of the dehydrated root.
  // Swap immediately; the detached island can finish hydration before teardown.
  pendingUnmount.add(island);
  event.stopImmediatePropagation();
}
