# Estética · LUMEN — tratamientos → yoga → antes/después

Recorrido de la demo real del estudio de estética y yoga, mudo, 1152x720,
H.264 + faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Segundo integrante del
linaje compartido del piloto Concesionario: **una sola captura desktop
continua** con clicks y arrastre reales, montada en el host compartido
`walkthrough-host.html` (browser-device-stage del piloto + rips inline de
`press-ripple` + cierre `cta-close`), con la paleta noche cálido / rosa de
LUMEN. No hay estados fabricados: cada pantalla es la demo servida, cada cue
salió de un tap medido y la comparativa se arrastrada de verdad, con su aviso
de simulación siempre en cámara.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Conocé los tratamientos y precios | ~3,4 s | `/estetica/` con la portada **"Seis tratamientos, precios a la vista"** y scroll real hasta la grilla: **"Limpieza facial profunda"** con el chip **"El más pedido"** y los precios finales a la vista ($ 62.000 / $ 84.000 / $ 72.000, IVA incluido). El poster se toma acá: grilla con precios, nunca frame negro. |
| 02 | Explorá las clases de yoga | ~3,4 s | Tap real en **"Yoga"** del header (cortina de navegación de la demo incluida); hero **"Clases por resultado, no por estilo"** y scroll hasta las cuatro clases (Descanso, Movilidad, Fuerza, Ansiedad) con horario, docente y precio final cada una. |
| 03 | Compará el antes y el después | ~6 s | Tap en **"Inicio"**; el hero de video ya rueda (ver calentamiento abajo) y un vuelo real por la home baja hasta la sección pinned `#antes-despues`. La isla React `AntesDespues` hidratada; press real sobre el tirador (cue del ripple) y arrastre continuo: revela el **"antes"** (~86 %), lo sostiene y limpia hacia el **"después"** (~16 %), con el aviso **"Simulación visual · no son fotos reales"** siempre en cámara. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura: línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: ~13 s (12,97 s probeado). |

El label **01** vive desde el frame 0; 02 y 03 entran con su beat. Los 3 taps
(**Yoga**, **Inicio**, el tirador de la comparativa) caen con rip de cursor +
doble anillo rosa clavado a la coordenada real del click; el arrastre continúa
desde ese press y su largo es de película (posiciones 42 → 86 → 16 sobre el
marco). No se toca WhatsApp en ningún paso.

### Calentamiento pre-film (tiempo gratis)

Los medios de esta demo son remotos: el hero es video de Mixkit y la
comparativa usa una foto de Unsplash. Antes de `begin()` el recorrido hace una
pasada espejo por la home (navega, espera el video rodando, baja hasta
`#antes-despues`, hidrata la isla y espera la foto completa) para llevarlos al
cache del navegador. La película solo filma la segunda pasada, con frames
reales. No fabrica ningún estado: visita la demo dos veces y filma la segunda.

### Honestidad de la comparativa

El antes/después de LUMEN es una simulación de color sobre una foto de stock
(así lo declara la propia web junto al control). El film lo muestra tal cual:
el arrastre es real, el aviso **"Simulación visual · no son fotos reales"**
permanece en cámara durante todo el beat y el rótulo cierra la objeción del
rubro ("¿Me van a retocar las fotos sin que me entere?") con **"Compará el
antes y el después"**.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que
inyecta el recorder: device 1088px (barra + pill `lumen.demo`),
`@@STEPS_HTML@@` (rótulos 01–03), `@@RIPS_HTML@@` (cada tap medido) y el
cierre con `@@CTA_AT@@`. La paleta y la pill vienen de la config de la demo
(`scripts/demo-videos/estetica.mjs`), no del template. La duración probeada
del clip recortado es el ground truth de todos los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] estetica [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/estetica.mjs` (`goto/begin/mark/tap/
  poster/smoothScroll` + el arrastre crudo de `page.mouse` para el tirador).
- **--dry-run**: captura + matemática de cues + recorte + proyecto HyperFrames
  + `hyperframes check --strict --json` con 0 errores. Deja el proyecto
  renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes de
  mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/estetica-recorrido.mp4` + `.webp`.

Requisitos: preview del sitio en 4321, Chrome del sistema (el bundled de
Playwright no pinta frames de video en headless), `TMPDIR=/var/tmp`.

## Integración

La card de estética en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El test
`tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough por
demo con video: poster, `src=null` y `paused` antes del click "Ver recorrido",
`muted+playsinline+controls` tras el click, pausa fuera del viewport y arranque
manual con movimiento reducido.
