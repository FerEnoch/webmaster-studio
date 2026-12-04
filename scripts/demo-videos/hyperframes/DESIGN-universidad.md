# Universidad · UNIVERSIDAD ALTA — comparar carreras → becas → preinscripción simulada

Recorrido de la demo real de la universidad privada, mudo, 1152x720, H.264 +
faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Tercer integrante del linaje
compartido del piloto Concesionario: **una sola captura desktop continua** con
clicks reales, montada en el host compartido `walkthrough-host.html`
(browser-device-stage del piloto + rips inline de `press-ripple` + cierre
`cta-close`), con la paleta azul nocturno / dorado de UNIVERSIDAD ALTA. No hay
estados fabricados: cada pantalla es la demo servida, cada cue salió de un tap
medido y la preinscripción la simula la propia app (ticket en pantalla,
"Demo: no se envían datos."), sin tocar WhatsApp.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Compará carreras lado a lado | ~4,1 s | `/carreras/` con la portada **"Elegí con los números a la vista"** y el buscador hidratado (isla `CarreraFinder`, "6 carreras coinciden con el filtro"). Clicks reales en **"Comparar"** de **"Ingeniería en Software"** y **"Administración y Finanzas"**: la tabla **"Comparación lado a lado"** ("2 de 3 carreras") con duración, modalidad, sede, área, salida laboral y arancel final ($ 68.000 / $ 58.000). El poster se toma acá: la comparativa con los números, nunca frame negro. |
| 02 | Consultá las cuatro becas | ~2,3 s | Tap real en **"Admisión"** del header (cortina de navegación incluida); vuelo por la página de admisión hasta la sección becas: **Beca Mérito (− 50%)**, Ayuda económica, Beca Residencia y Beca Progreso, con el aviso de que se piden **con el mismo formulario que la carrera**. |
| 03 | Probá la preinscripción | ~4,1 s | El paso a paso de admisión (isla `AdmisionFlow`): la carrera ya elegida queda resaltada → **"Modalidad"** → **"Elegir presencial"** → turno **"Viernes 11 · 15:00"** con **"Quedan 3"** → datos dummy **"Ana Gomez" / "11 1234 5678"** tipeados en cámara → **"Confirmación"** → el ticket **"Pase de admisión"** con código UA-xxxxx, sello **"RESERVADO"**, resumen **"Confirmado (demo)"** y **"Demo: no se envían datos."** a la vista ~1 s antes del cierre. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: 13,0 s (13,00 s probeado). |

El label **01** vive desde el frame 0; 02 y 03 entran con su beat. Los 7 taps
(Comparar ×2, Admisión, Modalidad, Elegir presencial, el turno Viernes 11 ·
15:00, Confirmación) caen con rip de cursor + doble anillo dorado clavado a la
coordenada real del click. Los datos del paso 3 son de prueba, locales a la
sesión de grabación; **no se toca WhatsApp** en ningún paso.

### Sin calentamiento pre-film

Nada de lo que queda en cámara es medio remoto: la comparativa, las becas y
el flujo de admisión son DOM de la demo (los videos de las bandas no se
cruzan en el recorrido). El recorrido solo espera las fuentes (`document.fonts`
loaded) para arrancar sin swap tipográfico en cámara y filma la primera
visita.

### Honestidad de la preinscripción

La demo no envía nada: el submit del flujo es estado local de React y el
ticket lleva el aviso **"Demo: no se envían datos."**, siempre en cámara
durante el cierre del beat 03, con el resumen lateral marcando
**"Confirmado (demo)"**.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que
inyecta el recorder: device 1088px (barra + pill `universidadalta.demo`),
`@@STEPS_HTML@@` (rótulos 01–03), `@@RIPS_HTML@@` (cada tap medido) y el
cierre con `@@CTA_AT@@` (10,5 s). La paleta y la pill vienen de la config de
la demo (`scripts/demo-videos/universidad.mjs`), no del template. La duración
probeada del clip recortado es el ground truth de todos los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] universidad [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/universidad.mjs` (`goto/begin/mark/tap/
  poster/smoothScroll`); una demo nueva aporta solo sus rutas y cues.
- **--dry-run**: captura + matemática de cues + recorte + proyecto HyperFrames
  + `hyperframes check --strict --json` con 0 errores. Deja el proyecto
  renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes de
  mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/universidad-recorrido.mp4` + `.webp`.

Requisitos: preview del sitio en 4321, Chrome del sistema, `TMPDIR=/var/tmp`.

## Integración

La card de universidad en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El test
`tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough por
demo con video: poster, `src=null` y `paused` antes del click "Ver recorrido",
`muted+playsinline+controls` tras el click, pausa fuera del viewport y
arranque manual con movimiento reducido.
