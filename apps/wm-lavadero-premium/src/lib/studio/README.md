# GT cyclorama

The GT is original to this app. Hermite profiles and joined surface patches describe the deck, rolled wings, open wheel wells and raked canopy; machined details and optics are separate geometry. `gt-still.webp` is a transparent WebP of its default real WebGL frame (1440 × 810), not licensed photography or a downloaded model. The studio environment is constructed from procedural softboxes, and the floor and paint/glass inspection use local GLSL. No runtime model, HDRI, texture download, third-party imagery or branded detail is involved.

## Home

Home hydrates one scene inside `Ritual`. `useRitualScroll` measures the hero, story rail and inspection frame; these slots are independent of the canvas and do not resize when its role changes. The scroll position drives the five camera stops (form, surface, protection, glass, result) through `StudioHandle.setScene`. The hero turns once every 15 seconds of visible, running time. A short camera handoff blends the current turn to the first shot, and reversing scroll returns to that same turn phase. The pause control stops the turn; reduced motion uses a fixed hero and stills for the story. The genuine `#tour` link retains Astro's navigation/history with native smooth scroll only when motion is allowed.

The inspection augments the existing paint shader with a screen-space split (`split`, 0–1). The same paint geometry and camera serve both sides, with a native range over the frame and a separate light adjustment. A short light sweep responds to entry or adjustment in normal motion. Loading or unsupported WebGL leaves the layout intact and the simulated comparison inactive. The original first-visit light reveal still plays only once per tab.

## Configurator

```tsx
import Studio, { PAINTS, type HotspotId, type Paint, type StudioHotspot, type Treatment } from './Studio';

// Props from the catalog/quote owner; a finish never changes the quote by itself.
const treatment: Treatment = 'completo';
const paint: Paint = 'titanio';
const hotspots: Partial<Record<HotspotId, StudioHotspot>> = {
  encerado: { label: 'Encerado', price: formattedWaxPrice, selected: waxSelected },
};
return <Studio kind="configurator" treatment={treatment} paint={paint}
  hotspots={hotspots} onHotspotToggle={toggleAddon} />;
```

The four anchors are `encerado`, `interior`, `vapor`, `detalle`. Pass catalog labels, already-formatted prices, `selected`, `disabled` and optional `describedBy`. Provide conventional add-on controls outside the viewer for all four, including when an anchor is occluded or WebGL is unavailable. `PAINTS` supplies Spanish labels and `hex` values for a visual-only swatch control. `ref.setView(...)` handles direct camera presets, and `ref.reset()` restores the general camera without changing options. `onStatusChange` can observe `ready` or `fallback` (initial loading is already reflected in the markup).

The live scene initializes only when intersecting and document-visible. Resize, document visibility, Astro swaps and context recovery share one invalidator; stationary content does not draw continuously. When a redraw is needed, a zero-timeout WebGL2 fence check keeps at most one submitted scene frame in flight. Motion still follows elapsed time, and suspension cancels the next animation frame rather than polling in the background. Hotspots project into DOM coordinates and use body/tire occlusion tests. If WebGL fails or is lost the base-aware still remains; the external catalog, quote and booking work independently of the canvas.

Before an Astro swap the studio suspends drawing. If the swap retains the studio, it can resume on the same canvas. If the studio leaves, it removes its listeners and observers, detaches the canvas, cancels pending frames and tweens, and disposes its GPU resources and renderer. The browser reclaims the released canvas context without a forced `WEBGL_lose_context` call, which can block the route while queued rendering completes.
