import { navigate, type TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { isPlainLinkClick, localLinkUrl, sameDocumentRoute } from './navigation';
import { appPath, appUrl } from './urls';

const scrollFlag = 'data-gg-link-scroll';
const scrollingKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

export function fragmentTarget(url: URL, page = document) {
  try {
    return page.getElementById(decodeURIComponent(url.hash.slice(1)));
  } catch {
    return null;
  }
}

function makeFocusable(target: HTMLElement | null) {
  if (target && target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1;
}

export function focusDestination(target: HTMLElement | null) {
  makeFocusable(target);
  target?.focus({ preventScroll: true });
}

export function installLinkScroll(resetCurtain: () => void) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let travel: AbortController | undefined;
  let pendingArrival: AbortController | undefined;
  let interruptionTail: AbortController | undefined;
  let visiblePage = new URL(location.href);
  let topTraversal = false;

  const saveScroll = () => window.dispatchEvent(new Event('scrollend'));

  // Only Astro's initiating fragment scroll sees smooth behavior. Ordinary
  // history restoration, direct loads and non-link viewport changes stay instant.
  function prepareTravel(target: HTMLElement | null) {
    if (motion.matches || document.hidden) return;
    const current = new AbortController();
    travel = current;
    const { signal } = current;
    root.setAttribute(scrollFlag, '');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (travel === current) root.removeAttribute(scrollFlag);
    }));
    const arrived = () => {
      if (!target) return scrollY === 0;
      const padding = parseFloat(getComputedStyle(root).scrollPaddingBlockStart) || 0;
      const margin = parseFloat(getComputedStyle(target).scrollMarginBlockStart) || 0;
      const max = root.scrollHeight - root.clientHeight;
      const goal = Math.min(max, Math.max(0, target.getBoundingClientRect().top + scrollY - padding - margin));
      return Math.abs(scrollY - goal) <= 2;
    };
    document.addEventListener('scrollend', () => {
      if (arrived()) current.abort();
    }, { signal });
    // Save the viewport through Astro before a reload or a quick Back at the
    // end of travel, without waiting for the compositor's delayed scrollend.
    document.addEventListener('scroll', () => { if (arrived()) saveScroll(); }, { signal, passive: true });
    window.addEventListener('beforeunload', saveScroll, { signal });
    const timeout = setTimeout(() => current.abort(), 1400);
    signal.addEventListener('abort', () => {
      if (travel === current) {
        root.removeAttribute(scrollFlag);
        travel = undefined;
      }
      clearTimeout(timeout);
    }, { once: true });
  }

  function stopTravel() {
    pendingArrival?.abort();
    pendingArrival = undefined;
    interruptionTail?.abort();
    if (!travel) return;
    travel.abort();
    window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
  }

  function settleInterruption(top: number) {
    const tail = new AbortController();
    interruptionTail = tail;
    const release = () => tail.abort();
    const url = location.href;
    const options = { signal: tail.signal, capture: true, passive: true };
    // The compositor can deliver queued samples after the instant stop. Don't
    // correct those once the user has supplied new input or left this fragment.
    for (const type of ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'popstate']) {
      window.addEventListener(type, release, options);
    }
    window.addEventListener('keydown', (event) => {
      const control = event.target;
      if (control instanceof HTMLInputElement && control.type === 'range' && scrollingKeys.includes(event.key)) return;
      release();
    }, options);
    window.addEventListener('scroll', () => {
      if (location.href !== url) release();
      else if (scrollY !== top) window.scrollTo({ top, behavior: 'instant' });
    }, options);
    const timeout = setTimeout(release, 90);
    tail.signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
  }

  function onLink(event: MouseEvent) {
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    if (!anchor || !isPlainLinkClick(event)) return;
    const to = localLinkUrl(anchor);
    if (!to) return;
    const from = new URL(location.href);
    const samePage = sameDocumentRoute(from, to);
    if (!samePage && !to.hash) return; // Ordinary route and query links are entirely Astro's.

    event.preventDefault();
    const replace = anchor.dataset.astroHistory === 'replace';
    if (!samePage) {
      // Our demo serves directory URLs with a trailing slash, even for an href that omits it.
      to.pathname = appUrl(appPath(to.pathname));
      void navigate(to.href, { sourceElement: anchor, history: replace ? 'replace' : 'auto' });
      return;
    }

    stopTravel();
    resetCurtain();
    to.pathname = from.pathname;
    const target = fragmentTarget(to);
    makeFocusable(target);
    const top = !to.hash;
    const href = to.href;
    // Astro's fast path requires a fragment. Use the browser's built-in #top
    // destination, then clean the address without replacing Astro's history state.
    if (top) to.hash = 'top';
    if (top || target) prepareTravel(target);
    void navigate(to.href, {
      sourceElement: anchor,
      history: replace || href === from.href ? 'replace' : 'auto',
      ...(top && { state: { ggScrollTop: true } }),
    });
    if (top) history.replaceState(history.state, '', href);
    if (top || target) focusDestination(top ? document.querySelector('main') : target);
  }

  // Body delegation runs after the mobile disclosure/tab handlers, before ClientRouter.
  const bind = () => document.body.addEventListener('click', onLink);
  bind();
  document.addEventListener('astro:after-swap', () => {
    visiblePage = new URL(location.href);
    bind();
  });
  document.addEventListener('astro:before-preparation', stopTravel);
  document.addEventListener('astro:before-swap', (event: TransitionBeforeSwapEvent) => {
    const { sourceElement, newDocument, to } = event;
    if (event.navigationType === 'traverse' || !to.hash || !(sourceElement instanceof HTMLAnchorElement)
      || !localLinkUrl(sourceElement)) return;
    const target = fragmentTarget(to, newDocument);
    if (!target) return;
    const swap = event.swap;
    event.swap = () => {
      swap();
      const destination = fragmentTarget(to);
      makeFocusable(destination);
      if (!destination || motion.matches || document.hidden) return;

      // Route styles can be installed by incoming scripts. Let Astro create its
      // normal history entry at the top without scrolling to the pre-style box.
      const hash = to.hash;
      to.hash = '';
      document.addEventListener('astro:after-swap', () => {
        to.hash = hash;
        history.replaceState(history.state, '', to.href);
        const arrival = new AbortController();
        pendingArrival = arrival;
        document.addEventListener('astro:page-load', async () => {
          // Use the styled layout (including its font metrics) before starting
          // one native fragment scroll. Reuse Astro's same-page fast path to
          // honor :target and keep the history entry created at the swap.
          destination.getBoundingClientRect();
          await document.fonts.ready;
          if (arrival.signal.aborted || !destination.isConnected || location.href !== to.href) return;
          pendingArrival = undefined;
          prepareTravel(destination);
          void navigate(to.href, { history: 'replace' });
        }, { once: true, signal: arrival.signal });
      }, { capture: true, once: true, signal: event.signal });
    };
  });

  // Traversing to an address we cleaned must also take Astro's same-document
  // fast path. Astro restores the saved position, not the temporary #top target.
  window.addEventListener('gg:before-history', (event) => {
    const { state } = (event as CustomEvent<PopStateEvent>).detail;
    if (!state) return; // Native entries and Astro's internal synthetic event.
    stopTravel();
    const to = new URL(location.href);
    if (state.ggScrollTop && !to.hash && sameDocumentRoute(visiblePage, to)) {
      topTraversal = true;
      to.hash = 'top';
      history.replaceState(history.state, '', to.href);
    }
  });
  window.addEventListener('popstate', () => {
    if (!topTraversal) return;
    topTraversal = false;
    const to = new URL(location.href);
    to.hash = '';
    history.replaceState(history.state, '', to.href);
    focusDestination(document.querySelector('main'));
  });
  for (const type of ['wheel', 'touchstart', 'pointerdown']) {
    window.addEventListener(type, stopTravel, { passive: true });
  }
  window.addEventListener('keydown', (event) => {
    if ((!travel && !pendingArrival) || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      const top = scrollY;
      stopTravel();
      settleInterruption(top);
    } else if (scrollingKeys.includes(event.key)) stopTravel();
  });
  document.addEventListener('focusin', (event) => {
    // Taking over a control (e.g. the paint comparison range) should not
    // leave the page drifting underneath keyboard or assistive input.
    if ((!travel && !pendingArrival) || !(event.target instanceof Element) || !event.target.matches('input, button, select, textarea')) return;
    const top = scrollY;
    stopTravel();
    settleInterruption(top);
  });
  motion.addEventListener('change', stopTravel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopTravel(); });
  window.addEventListener('pagehide', stopTravel);
}
