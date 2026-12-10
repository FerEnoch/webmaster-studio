# Arquitectura premium · ESTUDIO VETA — 3D interactivo → cotización dinámica → visita simulada

Recorrido de la demo real de la edición premium de arquitectura, mudo, 1152x720,
H.264 + faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Noveno integrante del linaje
compartido del piloto Concesionario: **una sola captura desktop continua** con
clicks reales, montada en el host compartido `walkthrough-host.html`
(browser-device-stage del piloto + rips inline de `press-ripple` + cierre
`cta-close`), con la paleta cálida de la demo: el casi negro de VETA
(`#14110d`) con tinta marfil `#efe9dc` y acento latón `#d9a441` (los mismos
valores que publica el catálogo). **Todo el film se graba con `reducedMotion:
reduce`** (regla del piloto), sin emulación de preferencia en ningún beat. No hay
estados fabricados: el héroe 3D del home es el Three.js diferido de la propia
demo, la cotización es el paso a paso real de `/cotizar/` con datos dummy
locales y la visita es la simulación de la propia demo ("Demo: no se envían
datos ni se cobra nada."). Nunca se toca WhatsApp ni ningún envío externo.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Navegá el modelo 3D interactivo · beat wow S7 (rótulo realzado en acento) | 0 → 4,16 s | El héroe del home con la **maqueta 3D WebGL** de la casa patio ya pintada en etapa **Plano** (calentamiento previo: `data-veta-ready`, canvas y controles a la vista). Dos taps reales en las etapas — **"Volumen"** levanta los muros, **"Entrega"** termina la casa con su ventanal cálido — y el **drag real** sobre el canvas orbita la cámara: cada pointermove repinta el WebGL, la única motion del film, 100% manual. El chip **"Patio"** marca su huella en la maqueta (filete de latón) y su precio orientativo en la ficha (**"US$ 52.920 orientativo"**). El poster se toma acá: la casa terminada, orbitada, con el patio marcado, nunca frame negro. |
| 02 | Probá la cotización dinámica | 4,16 → 7,18 s | El CTA del propio héroe (**"Cotizar mi proyecto"**) navega al paso a paso; su isla React (`client:visible`) hidrata al llegar, sin scroll. **"Proyecto completo"** preseleccionado ("Más pedido", **"desde $ 2.150.000"**), datos dummy tipeados en cámara y **"Escala"** abre las bandas de superficie con el honorario en vivo: **"80 a 150 m²"** mueve el Resumen a **$ 2.850.000** y **"150 a 300 m²"** a **$ 4.200.000 + seña $ 840.000** — el número cambia con cada tap, nada es fijo. |
| 03 | Agendá la visita simulada | 7,18 → 10,62 s | **"Visita"** abre la agenda del sitio: la franja **"Miércoles 25"** (09:30, 3 lugares) elegida con tap real y **"Tu pase"** completa el flujo local: **"Listo"**, ticket **"Pase de visita"** con sello **RESERVADO** y código **EV-xxxxx**, el Resumen en **"Reservado (demo)"** y el aviso **"Demo: no se envían datos ni se cobra nada."** a la vista. Ese estado final descansa hasta el cierre; los CTAs de WhatsApp quedan intactos. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: 13,13 s probeados (el cierre tapa los últimos 2,5 s, de 10,62 s al final). |

El label **01** vive desde el frame 0; 02 y 03 entran con su beat. Los 10 taps
(Volumen, Entrega, Patio, Cotizar mi proyecto, Escala, 80 a 150 m², 150 a 300
m², Visita, Miércoles 25 y Tu pase) caen con rip de cursor + doble anillo latón
clavado a la coordenada real del click (0,81 s, 1,62 s, 3,64 s, 4,57 s, 5,75 s,
6,37 s, 7,00 s, 7,59 s, 8,12 s y 8,70 s); el último deja el pase RESERVADO
descansado antes del cierre de los 10,62 s. Ningún dato sale de la sesión: el
cotizador es estado local de React y los CTAs de WhatsApp no se tocan.

### Movimiento reducido, de punta a punta

Regla del piloto, sin excepciones de beat: **todo el film se graba con
`reducedMotion: reduce`**. Bajo esa preferencia el héroe 3D de la demo pinta por
demanda en lugar de animar: cada cambio de etapa es un snap instantáneo
(`setThreeStage(id, instant)`) y no hay rAF perpetuo. La única motion del film es
la cámara orbitada por el drag real — manual, controlada por la mano, repintando
WebGL frame a frame — que es exactamente la experiencia pública que la demo
publica bajo `prefers-reduced-motion`. Nada de emulación de preferencia,
estados forzados ni claims de animación continua.

## Calentamiento pre-film

El film no scrollea: el héroe (etapas, controles, chips y ficha) entra entero en
el viewport 1152x720 y la isla del cotizador hidrata al llegar. El calentamiento
solo espera la señal de la propia demo: fuentes pintadas, 3D montado con su
primer render WebGL exitoso (`data-veta-ready`) con el canvas y los controles
("Scroll: cambiá de etapa · Arrastrá hacia los lados para girar.") a la vista. La
película arranca en la etapa Plano ya pintada: nada de swap tipográfico ni de
poster SVG en el frame 0.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que inyecta
el recorder: device 1088px (barra + pill `estudioveta.demo`), `@@STEPS_HTML@@`
(rótulos 01–03), `@@RIPS_HTML@@` (cada tap medido) y el cierre con `@@CTA_AT@@`
(10,62 s). La paleta y la pill vienen de la config de la demo
(`scripts/demo-videos/arquitectura-premium.mjs`), no del template. La duración
probeada del clip recortado (13,12 s) es el ground truth de todos los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] arquitectura-premium [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/arquitectura-premium.mjs` (`goto/begin/
  mark/tap/poster/hold/holdUntil`); una demo nueva aporta solo sus rutas y cues.
- **--dry-run**: captura + matemática de cues + recorte + proyecto HyperFrames +
  `hyperframes check --strict --json` con 0 errores. Deja el proyecto
  renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes de
  mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/arquitectura-premium-recorrido.mp4`
  (1.467.287 B) + `.webp` (47.948 B): 1.515.235 B entre ambos, dentro del
  presupuesto sin retry.

Requisitos: preview del sitio en 4321, Chrome del sistema, `TMPDIR=/var/tmp`.

## Integración

La card de arquitectura premium en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El test
`tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough por demo
con video: poster, `src=null` y `paused` antes del click "Ver recorrido",
`muted+playsinline+controls` tras el click, pausa fuera de viewport y arranque
manual con movimiento reducido.
