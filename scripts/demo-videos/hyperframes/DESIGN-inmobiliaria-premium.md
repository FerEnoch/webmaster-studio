# Inmobiliaria premium · ESTUDIO REAL STATE — tour fotográfico → asoleamiento 3D → simuladores/tasación → favoritos

Recorrido de la demo real de la inmobiliaria premium, mudo, 1152x720, H.264 +
faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Octavo integrante del linaje
compartido del piloto Concesionario: **una sola captura desktop continua** con
clicks reales, montada en el host compartido `walkthrough-host.html`
(browser-device-stage del piloto + rips inline de `press-ripple` + cierre
`cta-close`), con la paleta editorial de la demo: marfil/arena de Estudio
Real State (`#f4f1ea`/`#e7e1d5`) con tinta `#14130f` y acento latón
`#a8834b` (patrón claro del linaje, como locales catálogo). **Todo el film
se graba con `reducedMotion: reduce`** (regla del piloto), sin emulación de
preferencia en ningún beat. No hay estados fabricados: las cuatro
experiencias premium viven en la ficha real de Casa Laguna
(`/propiedades/casa-laguna-nordelta/`), la reserva es la simulación local de
la propia demo y el favorito queda en el localStorage de la sesión. Nunca se
toca WhatsApp ni ningún envío.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Recorré el tour fotográfico | 0 → 3,40 s | La sección **Recorrido** de la ficha ("Caminá la casa antes de visitarla."), con la foto de **Llegada** pintada y el storyboard de **Paradas del recorrido** asomando. Tres taps reales en **"Siguiente"**: **Llegada → Living → Cocina → Galería y pileta**, cada foto aparece al instante (movimiento reducido: sin transiciones). El poster se toma acá: el visor con la foto de la pileta y su caption, nunca frame negro. |
| 02 | Mirá el asoleamiento en 3D · beat wow S7 (rótulo realzado en acento) | 3,40 → 6,46 s | Descenso de rueda real hasta **"Mirá dónde da el sol."**: el **plano 2D** del lote (norte arriba, calle al frente, 22 × 41 m) cede el paso a la **maqueta 3D** con un tap real en **"Maqueta 3D"** — canvas WebGL renderizando en vivo — y el tap en **"Verano"** cambia la estación del sol: la posición del sol y la sombra de la huella se mueven en la maqueta, con la hora **15:30** y el readout **"Sol hacia el noroeste"** a la vista. |
| 03 | Probá los simuladores | 6,46 → 8,11 s | Descenso a **"Probá los números sin dejar datos."**: las tres tarjetas locales (valuación **"Estimación sintética: USD 906.240 para 320 m²"**, cuota **"USD 3.981/mes"** y la visita oscura) y el tap real en **"Simular reserva"** completa el flujo: **"Listo: tu visita simulada quedó para el Sábado a las 11:00. No agendamos nada real ni pedimos tus datos."** |
| 04 | Guardá tus favoritos | 8,11 → 10,66 s | Vuelo de rueda real de vuelta a la ficha: el corazón **"Guardar Casa Laguna en favoritos"** junto a su aviso **"Guardado solo en este navegador"**. Un tap real lo llena de latón (`aria-pressed=true`) y ese estado final descansa ~1,4 s hasta el cierre. |
| 05 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: 13,2 s (13,17 s probeado). |

El label **01** vive desde el frame 0; 02, 03 y 04 entran con su beat. Los 7
taps (Siguiente Living, Siguiente Cocina, Siguiente Galería y pileta, Maqueta
3D, Verano, Simular reserva y el corazón) caen con rip de cursor + doble
anillo latón clavado a la coordenada real del click (0,97 s, 1,71 s, 2,44 s,
4,57 s, 5,84 s, 7,59 s y 9,19 s); el último deja el corazón lleno descansado
antes del cierre de los 10,66 s. Ningún dato sale de la sesión: la reserva es
estado local de React y el favorito, localStorage del navegador de grabación.

### Movimiento reducido, de punta a punta

Regla del piloto, sin excepciones de beat: **todo el film se graba con
`reducedMotion: reduce`**. Bajo esa preferencia la propia demo deshabilita el
**"Modo guiado"** del recorrido ("No disponible con movimiento reducido.") y
suprime las transiciones de foto y canvas (`@media (prefers-reduced-motion:
reduce)` en la demo servida): el tour avanza solo con taps medidos, sin
autoplay. La maqueta 3D es la excepción honesta del film: WebGL real que
bajo movimiento reducido pinta un frame por interacción (el tap en
**"Maqueta 3D"** la revela, el tap en **"Verano"** re-renderiza el sol y la
sombra); nada de emulación de preferencia, estados forzados ni claims de
animación continua.

### Calentamiento pre-film

Una sola ficha concentra las cuatro experiencias, así que el espejo pre-film
recorre esa página: islas React hidratadas (`RoomTour`, `SolarLot`,
`Simulators`), las cinco fotos del recorrido cargadas clickeando las paradas
del storyboard (visor 1600w + thumbnails lazy) con vuelta a **Llegada**, la
maqueta 3D compilada esperando el botón **"Maqueta 3D"** habilitado
(`onReady`: primer render WebGL exitoso) y dejada cubierta por el **plano
2D** — el film la prende con su tap real —, y una pasada por los
simuladores. La película arranca en el Recorrido con la foto pintada y las
fuentes locales listas: nada de swap tipográfico ni de canvas negro en el
frame 0.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que
inyecta el recorder: device 1088px (barra + pill `realstate.demo`),
`@@STEPS_HTML@@` (rótulos 01–04), `@@RIPS_HTML@@` (cada tap medido) y el
cierre con `@@CTA_AT@@` (10,66 s). La paleta y la pill vienen de la config de
la demo (`scripts/demo-videos/inmobiliaria-premium.mjs`), no del template. La
duración probeada del clip recortado (13,16 s) es el ground truth de todos
los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] inmobiliaria-premium [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/inmobiliaria-premium.mjs` (`goto/begin/
  mark/tap/poster/smoothScroll/scrollOffsetOf`); una demo nueva aporta solo
  sus rutas y cues.
- **--dry-run**: captura + matemática de cues + recorte + proyecto
  HyperFrames + `hyperframes check --strict --json` con 0 errores. Deja el
  proyecto renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes
  de mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/inmobiliaria-premium-recorrido.mp4`
  (1.764.362 B) + `.webp` (179.658 B): 1.944.020 B entre ambos, dentro del
  presupuesto sin retry.

Requisitos: preview del sitio en 4321, Chrome del sistema, `TMPDIR=/var/tmp`.

## Integración

La card de inmobiliaria premium en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El
test `tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough
por demo con video: poster, `src=null` y `paused` antes del click "Ver
recorrido", `muted+playsinline+controls` tras el click, pausa fuera de
viewport y arranque manual con movimiento reducido.
