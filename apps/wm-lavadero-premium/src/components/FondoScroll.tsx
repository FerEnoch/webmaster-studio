import { useLayoutEffect, type RefObject } from 'react';
import { clamp, mix } from '../lib/studio/surfaces';
import type { StudioHandle } from './Studio';

/** Project the one live scene into the hero, story rail or paint frame. The slots
 * own the layout and never grow or collapse when the canvas changes roles. */
export function useRitualScroll(root: RefObject<HTMLDivElement | null>, studio: RefObject<StudioHandle | null>) {
  useLayoutEffect(() => {
    const host = root.current;
    const hero = host?.querySelector<HTMLElement>('.gg-cover-frame');
    const paint = host?.querySelector<HTMLElement>('.gg-inspector-frame');
    const dock = host?.querySelector<HTMLElement>('.gg-cinema-dock');
    const stops = [...(host?.querySelectorAll<HTMLElement>('[data-ritual-beat]') ?? [])];
    const rail = stops[0]?.querySelector<HTMLElement>('.gg-ritual-slot');
    if (!host || !hero || !paint || !dock || !rail || stops.length < 2) return;

    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const desktop = matchMedia('(min-width: 56rem)');
    let frame = 0;
    let placement = '';
    let cameraInput = '';
    function update() {
      frame = 0;
      if (!host || !hero || !paint || !dock || !rail) return;
      host.toggleAttribute('data-camera-story', motion.matches);
      const liveStory = motion.matches && host.dataset.renderer !== 'fallback';
      const rootBox = host.getBoundingClientRect();
      const cover = hero.getBoundingClientRect();
      const stage = paint.getBoundingClientRect();
      const wideStory = desktop.matches;
      // Land where enough of the comparison is visible to receive the car.
      // The compact rail starts the same handoff before it would leave view.
      const approach = innerHeight * (wideStory ? 1.33 : 1.48);
      const readingLine = wideStory ? Math.min(innerHeight * 0.89, 640) : innerHeight * 0.72;
      const transfer = clamp((approach - stage.top) / (approach - readingLine));
      const blend = transfer * transfer * (3 - 2 * transfer);
      const inspect = liveStory ? transfer === 1 : stage.top < innerHeight + 24;
      const marks = stops.map((stop) => stop.getBoundingClientRect().top);
      const line = innerHeight * 0.76;
      const next = marks.findIndex((mark) => mark > line);
      const progress = next === 0 ? 0 : next < 0 ? 1
        : (next - 1 + (line - marks[next - 1]) / (marks[next] - marks[next - 1])) / (marks.length - 1);
      const slideStart = rootBox.top + Math.max(72, innerHeight * 0.2);
      const handoff = clamp(-slideStart / Math.max(1, marks[0] - line - slideStart));

      let { left, top, width, height } = inspect ? stage : cover;
      if (!inspect && liveStory) {
        if (wideStory) top = Math.max(top, innerHeight * 0.1, 72);
        else if (cover.bottom < 0) {
          ({ left, top, width, height } = rail.getBoundingClientRect());
          const last = stops[stops.length - 1].getBoundingClientRect().bottom;
          top = Math.max(top, line - height * (0.75 + 0.5 * blend));
          // The rail normally stops with the last beat. During the transfer,
          // it can follow the scene into the inspector instead of fading out.
          const railLimit = last - height + innerHeight * blend;
          top = Math.min(top, railLimit);
        }
        left = mix(left, stage.left, blend);
        // Meet the stage at its own scroll velocity without pushing the car
        // down to the bottom edge while the incoming frame is still offscreen.
        top = mix(top, readingLine, blend) + (stage.top - readingLine) * transfer ** 4;
        width = mix(width, stage.width, blend);
        height = mix(height, stage.height, blend);
      }
      const storyMask = liveStory ? 1 - blend : 1;
      const style = `${left - rootBox.left},${top - rootBox.top},${width},${height},${storyMask}`;
      if (style !== placement) {
        placement = style;
        dock.style.setProperty('--dock-left', `${left - rootBox.left}px`);
        dock.style.setProperty('--dock-top', `${top - rootBox.top}px`);
        dock.style.setProperty('--dock-width', `${width}px`);
        dock.style.setProperty('--gg-studio-height', `${height}px`);
        dock.style.setProperty('--story-mask', String(storyMask));
      }
      host.toggleAttribute('data-paint-stage', inspect);
      host.toggleAttribute('data-story-stage', !inspect && motion.matches && cover.bottom < 0);
      const position = motion.matches ? progress : 0;
      const turn = motion.matches ? handoff : 1;
      const paintBlend = liveStory ? blend : undefined;
      const frameFront = liveStory && wideStory;
      const shot = `${position},${turn},${inspect},${paintBlend},${frameFront}`;
      if (shot !== cameraInput) {
        cameraInput = shot;
        studio.current?.setScene(position, turn, inspect, paintBlend, frameFront);
      }
    }
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = new ResizeObserver(request);
    for (const element of [host, hero, paint, rail, ...stops]) resize.observe(element);
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    motion.addEventListener('change', request);
    const dispose = () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      motion.removeEventListener('change', request);
    };
    document.addEventListener('astro:before-swap', dispose, { once: true });
    return () => {
      document.removeEventListener('astro:before-swap', dispose);
      dispose();
    };
  }, [root, studio]);
}
