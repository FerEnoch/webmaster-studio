# Inmobiliaria · CLAVE — filtros zona/tipo/precio/ambientes → ficha → visita simulada

Recorrido de la demo real de la inmobiliaria, mudo, 1152x720, H.264 +
faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Cuarto integrante del linaje
compartido del piloto Concesionario: **una sola captura desktop continua** con
clicks reales, montada en el host compartido `walkthrough-host.html`
(browser-device-stage del piloto + rips inline de `press-ripple` + cierre
`cta-close`), con la paleta verde noche / salvia de CLAVE. No hay estados
fabricados: cada pantalla es la demo servida, cada cue salió de un tap medido y
la visita la simula la propia app (pase en pantalla, "Demo: no se envían
datos."), sin tocar WhatsApp.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Filtrá por zona, tipo, precio y ambientes | ~3,4 s | `/propiedades/` con el buscador hidratado (isla `PropertyFinder`, "6 propiedades coinciden con tu búsqueda"). Clicks reales en los cuatro filtros de S9, en ese orden: **"Palermo"** (6 → 2), **"Casa"** (2 → 1), **"USD 250k - 400k"** y **"4 o más"**, con el aside marcando **"4 activo(s)"** y el contador en **"1 propiedad coincide con tu búsqueda."**: la **Casa de los años 30 con patio** es la única que pasa todo (nunca a cero). El poster se toma acá: la grilla filtrada con los chips activos y la tarjeta sobreviviente con su **USD 385.000**, nunca frame negro. |
| 02 | Abrí la ficha con sus números | ~2,0 s | Tap real en **"Ver la ficha"** de la tarjeta: la ficha de la casa abre con **"Precio de venta USD 385.000"** (precio final, impuestos incluidos) y la galería; un scroll firmado baja hasta **"Los números"** (148 m², 4 ambientes, antigüedad, orientación, cuota estimada) con el aside pegado que ofrece **"Agendar una visita"**. |
| 03 | Probá la visita simulada | ~5,2 s | Tap real en **"Agendar una visita"** del aside de la ficha: lleva `?prop=` al paso a paso del home, con la casa **preseleccionada** y sus **imperfecciones publicadas** a la vista (la firma de CLAVE) → **"Ver horarios"** → turno **"Martes 21 · 12:30"** con **"Quedan 2"** → **"Cargar mis datos"** → **"Ana Gomez" / "11 1234 5678"** tipeados en cámara → **"Confirmar mi visita"** → el ticket **"Pase de visita"** con código CLA-xxxxx, sello **"AGENDADA"**, resumen **"Confirmado (demo)"** y **"Demo: no se envían datos."** a la vista ~1 s antes del cierre. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: 13,1 s (13,13 s probeado). |

El label **01** vive desde el frame 0; 02 y 03 entran con su beat. Los 10 taps
(Palermo, Casa, USD 250k - 400k, 4 o más, Ver la ficha, Agendar una visita,
Ver horarios, Martes 21 · 12:30, Cargar mis datos, Confirmar mi visita) caen
con rip de cursor + doble anillo salvia clavado a la coordenada real del click;
el último a los 9,02 s deja el pase descansado antes del cierre. Los datos del
paso 3 son de prueba, locales a la sesión de grabación; **no se toca
WhatsApp** en ningún paso.

### Calentamiento pre-film

Los medios del recorrido son remotos (las seis fotos de la grilla, la galería
de la ficha que abre el film y el video del hero, que puede asomar al aterrizar
en `#visita`): antes de `begin()` el recorrido hace una pasada espejo por las
tres superficies — barrido por la grilla entera para cargar también las fotos
lazy, espera de la galería de la ficha y del hero rodando — para que el film
pinte frames reales al cruzarlos. La película arranca ya en el buscador, con
la isla hidratada y la grilla pintada: nada de swap tipográfico ni de fotos a
medio cargar en el frame 0.

### Honestidad de la visita

La demo no envía nada: el submit del flujo es estado local de React y el ticket
lleva el aviso **"Demo: no se envían datos."**, siempre en cámara durante el
cierre del beat 03, con el resumen lateral marcando **"Confirmado (demo)"**.
Las imperfecciones de la casa elegida se publican en el paso 1, antes de
agendar: eso es la promesa del rubro, no una trampa.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que
inyecta el recorder: device 1088px (barra + pill `clave.demo`),
`@@STEPS_HTML@@` (rótulos 01–03), `@@RIPS_HTML@@` (cada tap medido) y el
cierre con `@@CTA_AT@@` (10,62 s). La paleta y la pill vienen de la config de
la demo (`scripts/demo-videos/inmobiliaria.mjs`), no del template. La duración
probeada del clip recortado es el ground truth de todos los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] inmobiliaria [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/inmobiliaria.mjs` (`goto/begin/mark/tap/
  poster/smoothScroll`); una demo nueva aporta solo sus rutas y cues.
- **--dry-run**: captura + matemática de cues + recorte + proyecto HyperFrames
  + `hyperframes check --strict --json` con 0 errores. Deja el proyecto
  renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes de
  mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/inmobiliaria-recorrido.mp4` (1,95 MB) +
  `.webp` (39 KB): 1.994.719 B entre ambos, dentro del presupuesto sin retry.

Requisitos: preview del sitio en 4321, Chrome del sistema, `TMPDIR=/var/tmp`.

## Integración

La card de inmobiliaria en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El test
`tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough por
demo con video: poster, `src=null` y `paused` antes del click "Ver recorrido",
`muted+playsinline+controls` tras el click, pausa fuera de viewport y arranque
manual con movimiento reducido.
