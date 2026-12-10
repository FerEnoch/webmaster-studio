# Locales catálogo · TELAR — filtros categoría/talle/color → variante en stock → colecciones + guía de talles

Recorrido de la demo real del catálogo de ropa, mudo, 1152x720, H.264 +
faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Sexto integrante del linaje
compartido del piloto Concesionario: **una sola captura desktop continua** con
clicks reales, montada en el host compartido `walkthrough-host.html`
(browser-device-stage del piloto + rips inline de `press-ripple` + cierre
`cta-close`), con la paleta clara de TELAR (papel crema, tinta casi negra,
acento terracota): el primer film del linaje sobre una demo de fondo claro.
No hay estados fabricados: cada pantalla es la demo servida, los tres filtros
se eligen de verdad en sus selects y el stock por variante lo pinta la propia
demo. Nunca se toca WhatsApp: el catálogo no tiene checkout y la variante solo
se consulta.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Combiná categoría, talle y color | ~3,3 s | `/catalogo/` desde arriba: **"Las ocho prendas, sin vueltas"**, la fila de filtros y la cuenta **"8 de 8 prendas"**. Tres taps reales sobre los selects: **categoría "Camisas"** (la cuenta cae a **"1 de 8 prendas"**) → **talle "M"** → **color "Crudo"**. Queda una sola prenda: la **Camisa de lino** con su insignia **"En stock"**. El scroll firmado baja al cuerpo de la card: foto, **$ 58.000** y **"Ver ficha completa →"**. El poster se toma acá: la grilla filtrada con la cuenta y los selects elegidos, nunca frame negro. |
| 02 | Consultá el stock por variante | ~2,0 s | Tap real en **"Ver ficha completa →"**: la ficha de la Camisa de lino con precio final y **"Precio final, IVA incluido. Esta prenda se vende solo en el local."** El scroll baja a **"Variantes y disponibilidad"**: el color **Crudo** viene elegido y la ficha ya publica **"Disponible en el local: 4 unidades."** (talle XS por defecto). Tap real en el talle **M**: **"Disponible en el local: 8 unidades."** — el stock es por variante color+talle y se lee en cámara, sin tocar WhatsApp. |
| 03 | Recorré colecciones y guía de talles | ~5,5 s | La guía entra por el link **"ver guía"** de la propia ficha (al lado de los talles): **"El talle que te queda bien"** con las mesas **"Partes de arriba"**/**"Partes de abajo"** en centímetros. Un tap en la navegación del header lleva a **Colecciones**: **"Tres formas de vestirse"** y sus tres grids (**Lino de verano**, **Oficina flexible**, **Noche simple**), donde el film descansa. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: 13,3 s (13,33 s probeado). |

El label **01** vive desde el frame 0; 02 y 03 entran con su beat. Los 7 taps
(categoría, talle, color, Ver ficha completa, talle M, ver guía, Colecciones)
caen con rip de cursor + doble anillo terracota clavado a la coordenada real
del click (0,72 s, 1,37 s, 1,97 s, 3,29 s, 4,57 s, 5,26 s y 6,01 s); el último
deja las colecciones descansadas antes del cierre de los 10,82 s. Ningún dato
sale de la sesión: no hay formularios ni envíos en todo el recorrido.

### Calentamiento pre-film

Las fotos de las ocho prendas son locales y lazy (la ficha es priority): antes
de `begin()` el recorrido hace una pasada espejo — un barrido por el catálogo
entero que lleva las ocho fotos al cache del navegador, la ficha de la camisa,
otro barrido por las colecciones (los mismos archivos) y una visita a la guía —
para que el film pinte frames reales al cruzarlas. La película arranca en el
catálogo con las fuentes pintadas y la primera fila de la grilla cargada: nada
de swap tipográfico ni de fotos a medio cargar en el frame 0.

### Orden de S11

El sketch de beats dice "colecciones + guía de talles"; el film las recorre al
revés y con razón de UI: el link **"ver guía"** vive en la propia ficha, al
lado de los talles, así que la guía entra natural desde el contexto de la
variante, y las colecciones cierran el film por la navegación del header,
dejando el recorrido en el cierre editorial de **"Tres formas de vestirse"**.
Ambas superficies quedan en cámara dentro del mismo beat 03.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que
inyecta el recorder: device 1088px (barra + pill `telar.demo`),
`@@STEPS_HTML@@` (rótulos 01–03), `@@RIPS_HTML@@` (cada tap medido) y el cierre
con `@@CTA_AT@@` (10,82 s). La paleta y la pill vienen de la config de la demo
(`scripts/demo-videos/locales-catalogo.mjs`), no del template. La duración
probeada del clip recortado (13,33 s) es el ground truth de todos los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] locales-catalogo [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/locales-catalogo.mjs` (`goto/begin/mark/
  tap/poster/smoothScroll`); una demo nueva aporta solo sus rutas y cues.
- **--dry-run**: captura + matemática de cues + recorte + proyecto HyperFrames
  + `hyperframes check --strict --json` con 0 errores. Deja el proyecto
  renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes de
  mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/locales-catalogo-recorrido.mp4` (1,88 MB) +
  `.webp` (23 KB): 1.997.961 B entre ambos, dentro del presupuesto sin retry.
  Warnings cosméticas del render (GOP disperso del clip fuente), ninguna de
  `check --strict`.

Requisitos: preview del sitio en 4321, Chrome del sistema, `TMPDIR=/var/tmp`.

## Integración

La card de locales catálogo en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El test
`tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough por
demo con video: poster, `src=null` y `paused` antes del click "Ver recorrido",
`muted+playsinline+controls` tras el click, pausa fuera de viewport y arranque
manual con movimiento reducido.
