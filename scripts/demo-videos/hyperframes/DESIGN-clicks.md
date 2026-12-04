# Concesionario · Versión D — scroll desktop + clicks

Desktop 1152x720, mudo, 13-16s, H264. Browser chrome ámbar (linaje A) + 4 rips
inline adaptados de `press-ripple` (cursor + doble anillo).

## Flujo

| # | Beat | Qué se ve |
|---|------|-----------|
| 01 | Hero + scroll | Home real con video rodando, scroll down/up por las secciones, click en "Ver usados". |
| 02 | Stock + scroll | Grilla completa sin filtrar (varios autos), scroll, click en la primera "Ver la ficha". |
| 03 | Ficha + scroll | Ficha con cuota a la vista, scroll down/up. |
| 04 | Cuotas + click | Click en Plazo 36→12, importes actualizados. |
| 05 | Cierre | "Explora la solución real" + "Explorar solución". |

## Recorder

`scripts/demo-videos/clicks-scroll.mjs` — Playwright desktop, smoothScroll con
wheel, taps con coordenadas mapeadas al box del device (`toComp`). Cues con
tiempos de video + TAP*_X/Y en px de composición. Presupuesto MP4+poster ≤2MB.
