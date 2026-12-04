# Arquitectura · ESTUDIO TRAZO — proyectos → antes/después → presupuesto

Recorrido de la demo real del estudio de arquitectura, mudo, 1152x720, H.264 +
faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Quinto integrante del linaje
compartido del piloto Concesionario: **una sola captura desktop continua** con
clicks reales, montada en el host compartido `walkthrough-host.html`
(browser-device-stage del piloto + rips inline de `press-ripple` + cierre
`cta-close`), con la paleta casi negra azulada y acento azul acero de ESTUDIO
TRAZO. No hay estados fabricados: cada pantalla es la demo servida, cada cue
salió de un tap medido y la cotización la simula la propia app (ticket en
pantalla, "Demo: no se envían datos."), sin tocar WhatsApp.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Explorá las obras y sus fichas | ~2,2 s | `/obras/` desde arriba: el encabezado **"Cuatro obras con su ficha completa"** y la banda **"Recuperar un edificio es un proyecto, no un encargo menor"** rodando con frames reales. Un scroll firmado baja hasta la ficha de la **Casa Duna**: **01**, año **2024**, **186 m²**, estado **Terminada**, zona **San Isidro**, con su par **Antes / Después** asomando a la derecha. |
| 02 | Compará el antes y el después | ~1,4 s | El poster se toma acá: la ficha de la Casa Duna con su par **Antes**/**Después** y los rótulos de estado a la vista, nunca frame negro. Otro scroll firmado baja al **Colectivo Azcuénaga** (**2025**, **420 m² · 8 unidades**, **Villa Crespo**) con su propio par **Antes / Después**: el antes y el después viven en cada ficha, no solo en la primera. |
| 03 | Probá el presupuesto simulado | ~7,2 s | Tap real en **"Cotizar un proyecto así"** de la ficha del Azcuénaga: lleva a `/#cotizacion` del home, con la isla de cotización hidratada y el **"Resumen de la simulación"** siempre a la derecha. El paso 1 ya trae **"Proyecto completo"** preseleccionado (chip **"Más pedido"**, honorario **"desde $ 1.850.000"** a la vista) → **"Superficie y alcance"** → escala **"80 a 150 m²"** (**"10 a 14 semanas"**, con su **"Qué incluye en esta escala"**) → **"Tus datos"** → **"Ana Gomez" / "11 1234 5678"** tipeados en cámara → **"Confirmación"** → **"Listo"** y el ticket **"Consulta de proyecto"** con sello **"COTIZACIÓN"**, código **ET-xxxxx**, el aviso **"Demo: no se envían datos."** y el resumen lateral marcando **"Consultado (demo)"**. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: 13,3 s (13,33 s probeado). |

El label **01** vive desde el frame 0; 02 y 03 entran con su beat. Los 5 taps
(Cotizar un proyecto así, Superficie y alcance, 80 a 150 m², Tus datos,
Confirmación) caen con rip de cursor + doble anillo azul acero clavado a la
coordenada real del click; el último a los 7,60 s deja el ticket descansado
antes del cierre de los 10,82 s. Los datos del paso 3 son de prueba, locales a
la sesión de grabación; **no se toca WhatsApp** en ningún paso.

### Calentamiento pre-film

Los medios del recorrido son remotos (la banda de video de Obras y las seis
fotos lazy de las fichas: los dos pares antes/después que abre el film y las
fotos de Galería Curva y Casa Pórtico): antes de `begin()` el recorrido hace
una pasada espejo — un barrido por la página de Obras entera que lleva las
fotos al cache del navegador y una visita a `/#cotizacion` con la isla de
cotización hidratada — para que el film pinte frames reales al cruzarlos y la
navegación del beat 03 ya encuentre la página caliente. La película arranca en
Obras con las fuentes pintadas y la banda rodando: nada de swap tipográfico ni
de fotos a medio cargar en el frame 0.

### Honestidad de la cotización

La demo no envía nada: el submit del paso a paso es estado local de React y el
ticket lleva el aviso **"Demo: no se envían datos."**, siempre en cámara durante
el cierre del beat 03, con el resumen lateral marcando **"Consultado (demo)"**.
El honorario de referencia ("desde $ 1.850.000, final, IVA incluido") y el
plazo por escala se publican antes de pedir un solo dato: la promesa del
rubro, no una trampa.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que
inyecta el recorder: device 1088px (barra + pill `estudiotrazo.demo`),
`@@STEPS_HTML@@` (rótulos 01–03), `@@RIPS_HTML@@` (cada tap medido) y el cierre
con `@@CTA_AT@@` (10,82 s). La paleta y la pill vienen de la config de la demo
(`scripts/demo-videos/arquitectura.mjs`), no del template. La duración
probeada del clip recortado es el ground truth de todos los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] arquitectura [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/arquitectura.mjs` (`goto/begin/mark/tap/
  poster/smoothScroll`); una demo nueva aporta solo sus rutas y cues.
- **--dry-run**: captura + matemática de cues + recorte + proyecto HyperFrames
  + `hyperframes check --strict --json` con 0 errores. Deja el proyecto
  renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes de
  mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/arquitectura-recorrido.mp4` (1,87 MB) +
  `.webp` (39 KB): 1.906.123 B entre ambos, dentro del presupuesto sin
  retry. Warnings cosméticas del render (GOP disperso del clip fuente),
  ninguna de `check --strict`.

Requisitos: preview del sitio en 4321, Chrome del sistema, `TMPDIR=/var/tmp`.

## Integración

La card de arquitectura en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El test
`tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough por
demo con video: poster, `src=null` y `paused` antes del click "Ver recorrido",
`muted+playsinline+controls` tras el click, pausa fuera de viewport y arranque
manual con movimiento reducido.
