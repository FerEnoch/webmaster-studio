# Lavadero premium · GLOSS & GLASS — cotización por tamaño → entrada con desplazamiento → reserva

Recorrido de la demo real del lavadero premium, mudo, 1152x720, H.264 +
faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Séptimo integrante del linaje
compartido del piloto Concesionario: **una sola captura desktop continua** con
clicks reales, montada en el host compartido `walkthrough-host.html`
(browser-device-stage del piloto + rips inline de `press-ripple` + cierre
`cta-close`), con la paleta de la demo: la noche cálida de GLOSS & GLASS
(`#101114`) y el cobre de showroom (`#D08A3E`). **Todo el film se graba con
`reducedMotion: reduce`** (regla del piloto), sin emulación de preferencia en
ningún beat. No hay estados fabricados: cada pantalla es la demo servida, la
cotización la recalcula el propio configurador, la entrada se recorre con
scroll real y la reserva termina en el pase simulado. Nunca se toca WhatsApp
ni ningún envío.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Cotizá en vivo por tamaño | 0 → 1,56 s | `/servicios/` en el configurador **"Armá tu tratamiento"**: paso **"01 · Tu vehículo"** a la izquierda y el resumen **"Tu tratamiento"** pegado a la derecha. Tap real en **"Camioneta o SUV"**: el resumen recalcula en vivo — **"Camioneta o SUV · Gloss Signature"**, base **$ 44.900**, **Total $ 44.900**, **Seña (20%) $ 9.000** — y los tres niveles del paso 02 vuelven a publicar sus precios para el tamaño elegido. El poster se toma acá: el configurador cotizando, nunca frame negro. |
| 02 | Recorré la entrada interactiva · beat wow S7 (rótulo realzado en acento) | 1,56 → 5,41 s | Corte al home: hero **"El auto impecable. Vos, en la barra."** con la luz de showroom en su frame estático de movimiento reducido. Rueda real hasta **"Entrás, se transforma, descontracturás"** y descenso legible por las **tres escenas del recorrido** (**Llegás · El box a la vista**, **Se transforma · Manos sobre el auto**, **Descontracturás · La barra hace lo suyo**): el tríptico escalonado de tarjetas `relative` —la entrada tal como la publica la demo bajo `prefers-reduced-motion`— cruza la cámara a ritmo de lectura, con el fondo WebGL en su único frame estático. Todo el film es `reducedMotion: reduce` (ver abajo). |
| 03 | Probá la reserva simulada | 5,41 → 10,74 s | `/reservar/`, la reserva **"en cuatro pasos"**: tap en **"Camioneta o SUV"** (paso 1) → **"Elegir el lavado"** → paso 2 con el nivel **Gloss Integral** y **"Total del lavado $ 68.900"** → **"Elegir el turno"** → tap en el turno **"Jueves 20 11:30" ("Quedan 2"**) → datos de prueba dummy locales (**"Seña (20%)"** visible) → **"Confirmar y ver mi pase"** → **"Listo"** con el pase **RESERVADO** y su código **GG-#####** (Total $ 68.900 / Sena $ 13.800). Sin tocar WhatsApp. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: 13,3 s (13,27 s probeado). |

El label **01** vive desde el frame 0; 02 y 03 entran con su beat. Los 6 taps
(camioneta del configurador, camioneta de la reserva, "Elegir el lavado",
"Elegir el turno", el turno y "Confirmar y ver mi pase") caen con rip de
cursor + doble anillo cobre clavado a la coordenada real del click (0,86 s,
5,86 s, 6,30 s, 6,73 s, 7,18 s y 8,53 s); el último deja el pase descansado
~2,2 s antes del cierre de los 10,74 s. Ningún dato sale de la sesión: el
submit es la simulación local de la demo.

### Movimiento reducido, de punta a punta

Regla del piloto, sin excepciones de beat: **todo el film se graba con
`reducedMotion: reduce`**. Bajo esa preferencia la propia demo publica la
entrada como tríptico escalonado de tarjetas `relative` — su CSS suprime el
pinneo sticky (`@media (prefers-reduced-motion: reduce){ .gg-tour-card{
position: relative; top: auto } }`, verificado en la demo servida) — y su
fondo WebGL pinta un solo frame estático. El beat de la entrada filma
exactamente esa entrada pública de movimiento reducido: un descenso legible
con rueda de mouse real por las tres escenas mientras el tríptico cruza la
cámara. Nada de emulación de preferencia, estados forzados ni claims de
movimiento sticky o WebGL.

### Calentamiento pre-film

Fuentes remotas (Bodoni/Archivo) e islas React: una pasada por
`/servicios/` (isla Configurador), `/reservar/` (isla LavadoBooking) y el
home — con un barrido entero que lleva las fotos del recorrido (túnel,
técnico, brindis) al cache del navegador — para que la entrada pinte frames
reales al cruzarla. La película arranca en el configurador con las fuentes
pintadas y el resumen hidratado: nada de swap tipográfico ni de fotos a
medio cargar en el frame 0.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que
inyecta el recorder: device 1088px (barra + pill `glossglass.demo`),
`@@STEPS_HTML@@` (rótulos 01–03), `@@RIPS_HTML@@` (cada tap medido) y el
cierre con `@@CTA_AT@@` (10,74 s). La paleta y la pill vienen de la config
de la demo (`scripts/demo-videos/lavadero-premium.mjs`), no del template. La
duración probeada del clip recortado (13,24 s) es el ground truth de todos
los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] lavadero-premium [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/lavadero-premium.mjs` (`goto/begin/mark/
  tap/poster/smoothScroll/scrollOffsetOf`); una demo nueva aporta solo sus
  rutas y cues.
- **--dry-run**: captura + matemática de cues + recorte + proyecto
  HyperFrames + `hyperframes check --strict --json` con 0 errores. Deja el
  proyecto renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes de
  mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/lavadero-premium-recorrido.mp4`
  (1.433.894 B) + `.webp` (39.022 B): 1.472.916 B entre ambos, dentro del
  presupuesto sin retry.

Requisitos: preview del sitio en 4321, Chrome del sistema, `TMPDIR=/var/tmp`.

## Integración

La card de lavadero premium en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El
test `tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough
por demo con video: poster, `src=null` y `paused` antes del click "Ver
recorrido", `muted+playsinline+controls` tras el click, pausa fuera de
viewport y arranque manual con movimiento reducido.
