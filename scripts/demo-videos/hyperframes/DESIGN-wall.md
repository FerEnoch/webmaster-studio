# Concesionario · Piloto Versión C — muro mobile full-width

Tour de la demo real de AUTOPISTA, mudo, 1152x720, 13-16 s, H.264. Es la
versión C del piloto, sobre el linaje A (misma paleta ámbar y mismo cierre
`cta-close`): **un muro de tres celulares que ocupa todo el ancho** y recorre
la web real — home → stock con varios autos → ficha — con clicks animados
sobre las interacciones reales. No comparte archivos con la versión D.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Home real | ~3,9 s | Muro entero en escena (registro `browser-device-stage`, enum `phone`, ×3). El phone izquierdo reproduce el home grabado en vivo (390x780) y hace scroll hasta **"Ver el stock"**: el cursor (adaptación inline de `press-ripple`) llega, aprieta y larga dos anillos ámbar mientras la web navega de verdad. Los otros dos quedan atenuados con su poster. |
| 02 | Stock + filtro | ~4,6 s | El phone central se enciende con la isla `StockFilters` hidratada ("4 unidades coinciden"). Tap real sobre el slider de precio → el contador pasa a **3 unidades** y la grilla reordena en vivo; scroll por las cards restantes (varios autos, nunca 1 filtrado); tap sobre **"Ver la ficha"** con ripple. |
| 03 | Ficha + turno | ~3,6 s | El phone derecho abre la ficha con la **cuota estimada a la vista**, scroll por la ficha técnica y tap real sobre **"El turno"** (form pre-cargado fuera de cámara): el paso 2 con los horarios aparece en vivo. |
| 04 | Cierre | 2,7 s | `cta-close` (registro) con línea exacta **"Explora la solución real"** y cápsula **"Explorar solución"**, acento ámbar. |

El label **01** vive desde el frame 0 (es parte del thumbnail social, como la
address pill del linaje A); 02 y 03 entran con su beat. Cámara: un push lento
único 1 → 1,045 y spotlight por phone (0,62 el inactivo), nunca pans.

## Composición

`hyperframes/concesionario-wall.html` — cues `@@...@@` que inyecta el
recorder. **3 phones × 360px + 2 gutters × 36px = 1152px exactos**; los
screens son 344x688 (1:2, el mismo aspecto que la captura 390x780, así el
video mapea píxel a píxel sin crop). El journey completo es **una sola
captura** (`assets/journey.webm`): cada phone abre su ventana de clip con
`data-media-start` en el offset medido, y su poster PNG (screenshot del
mismo instante) queda debajo — el montaje del video es invisible. Los 4
rips (cursor + anillos) son clips de gráficos posicionados en el punto exacto
donde cayó cada tap real.

## Recorder

`scripts/demo-videos/mobile-wall.mjs [--dry-run] [URL local terminada en /]`
— graba con Playwright (viewport mobile 390x780, touch, reduced motion) el
journey continuo: espera el hero y la hidratación real de `StockFilters`,
valida "4 → 3 unidades coinciden", pre-carga el form del test drive fuera de
cámara y confirma el paso 2. Como el reloj del WebM de Playwright deriva unos
puntos por ciento del reloj de pared, el recorder quema **dos flashes de
calibración** (magenta al inicio, cyan al final) y los busca dentro del WebM
para resolver el mapeo exacto wall→video: los `data-media-start` y los cues
de cada ripple quedan clavados al frame real del tap. Sin ffmpeg.

- **--dry-run**: captura + calibración de reloj + validación de cues y
  dimensiones + `hyperframes check` (0 errores). Deja el proyecto renderizable
  tal cual y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (requiere ffmpeg/ffprobe en PATH o
  `HYPERFRAMES_FFMPEG_PATH`/`HYPERFRAMES_FFPROBE_PATH`, las mismas vars que
  honra el CLI): `check` + `render --strict --no-best-effort` + validación
  ffprobe (H.264 mudo 1152x720, 13-16 s) + poster webp + tope de 2 MB con un
  retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/concesionario-recorrido-wall.mp4` + `.webp`.

Requisitos: preview del sitio en el puerto 4321, Chrome del sistema (el
bundled de Playwright no pinta frames de video en headless y la calibración
lo necesita) y `TMPDIR=/var/tmp`.
