import type { NavItem } from "@lib/types";
import { appPath, appUrl } from "@lib/urls";

export interface StudioNavItem extends NavItem {
  current: boolean;
}

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
export const isIntegratedDemo = import.meta.env.BASE_URL.startsWith("/demos/");

export function isPlainLinkClick(event: MouseEvent) {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey
    && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function localLinkUrl(anchor: HTMLAnchorElement) {
  if (!anchor.getAttribute("href") || anchor.matches("[download], [data-astro-reload], [data-gg-scroll-native]")
    || (anchor.target && anchor.target.toLowerCase() !== "_self")) return;
  const url = new URL(anchor.href);
  if (url.origin !== location.origin || url.protocol !== location.protocol
    || (base && url.pathname !== base && !url.pathname.startsWith(`${base}/`))) return;
  return url;
}

export function sameDocumentRoute(from: URL, to: URL) {
  return from.origin === to.origin && appPath(from.pathname) === appPath(to.pathname) && from.search === to.search;
}

/** Resolve kit links once for both pieces of chrome, including the standalone base. */
export function studioNavigation(nav: NavItem[], pathname: string): StudioNavItem[] {
  const current = appPath(pathname);
  return nav.map((item) => {
    const href = appUrl(item.href);
    const path = appPath(href.split(/[?#]/)[0]);
    return {
      ...item,
      href,
      current: current === path || (path !== "/" && current.startsWith(`${path}/`)),
    };
  });
}
