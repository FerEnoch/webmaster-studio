# Concesionario · Piloto Versión A — hero + stock amplio + mobile

Tour de la demo real de AUTOPISTA, mudo, 1152x720, 13-16 s, H.264. Es la
versión A del piloto: **el home, todo el stock sin filtrar y un momento mobile
real**, cerrando con el CTA nuevo. La versión B (ficha + financiación + B-roll)
vive aparte y no comparte archivos con esta.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Hero del home real | ~2,9 s | Chrome browser (registro `browser-device-stage`) con el home grabado en vivo: video de fondo, titular y CTAs. |
| 02 | Stock sin filtrar | ~4,3 s + navegación real | Click en "Ver usados", isla hidratada, contador "4 unidades coinciden" y un scroll que revela el resto de la grilla. **Nunca se filtra a 1 auto.** |
| 03 | Mobile real | ~3,4 s | Corte de escena al marco phone (enum `phone` del mismo componente): el mismo home grabado con viewport angosto de Playwright (390x844), menú mobile incluido. No es un desktop re-escalado. |
| 04 | Cierre | 2,5 s | `cta-close` (registro) con línea exacta **"Explora la solución real"** y cápsula **"Explorar solución"**, acento ámbar de la marca. |

## Composición

`hyperframes/concesionario-stock.html` — cues `@@...@@` que inyecta el
recorder. El clip de desktop (`assets/hero-stock.mp4`) corre de 0 a
`DESKTOP_END`; el clip mobile (`assets/mobile.mp4`) monta exactamente ahí
(mismo track 0, ventanas disjuntas) y el stage del navegador cae en 0,4 s para
que nunca se congele el último frame. Cámara: un solo push lento durante el
beat desktop, reset para el corte mobile. Labels `01/02/03` idénticos en estilo
al recorrido existente.

## Recorder

`scripts/demo-videos/stock-mobile.mjs [URL local terminada en /]` — graba con
Playwright (reduced motion, para que el máscara de titulares asiente al
instante y el video de fondo ruede), espera la hidratación real de
`StockFilters` y el video del hero con `currentTime > 0.4`, saca el poster PNG
de la grilla sin filtrar, recorta con ffmpeg y renderiza con HyperFrames
0.9.98 (`check` + `render --strict --no-best-effort`). Valida: H.264 mudo
1152x720, 13-16 s, MP4+poster ≤ 2 MB (un retry a CRF 23 si pesa).

Requisitos: preview del sitio en el puerto 4321, `ffmpeg`/`ffprobe` en PATH (o
`HYPERFRAMES_FFMPEG_PATH` / `HYPERFRAMES_FFPROBE_PATH`, las mismas variables
que honra el CLI de HyperFrames) y `TMPDIR=/var/tmp`. Salida:
`apps/wm-portfolio/public/media/concesionario-recorrido-stock.mp4` + `.webp`
(los archivos del recorrido original no se tocan).
