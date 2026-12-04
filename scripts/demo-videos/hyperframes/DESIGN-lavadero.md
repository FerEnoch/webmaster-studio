# Lavadero · ESQUINA BRILLO — servicios+precios → bar → reserva simulada

Recorrido de la demo real del lavadero, mudo, 1152x720, H.264 + faststart,
MP4 + poster webp ≤ 2 MB. Integrante del linaje compartido del piloto
Concesionario: **una sola captura desktop continua** con clicks reales,
montada en el host compartido `walkthrough-host.html` (browser-device-stage
del piloto + rips inline de `press-ripple` + cierre `cta-close`), con la
paleta azul noche / cian de ESQUINA BRILLO. No hay estados fabricados: cada
pantalla es la demo servida, cada cue salió de un tap medido.

**Piloto de ritmo S8–S11** (T7): esta demo es el primer ejemplo del
feedback de ritmo; las demás no cambian hasta que este film esté aprobado.

- **S8 duración**: `filmRange: [18, 20]` en la config de la demo — gate
  propio solo para el piloto; el gate compartido de las demás demos sigue
  siendo 10–18 s. Objetivo: **film de ~19,7 s** (el anterior era 15,0 s).
  El +4–5 s se gana en el contenido (precios, café, beats de la reserva,
  el pase a plena vista), no en espera muerta.
- **S9 ritmo**: holds legibles en la portada, la grilla de precios
  (~1,6 s) y la carta (~1,65 s); la reserva en cuatro acciones con beat
  propio (0,35–0,5 s entre taps), y el ticket descansa encuadrado antes
  del cierre (colchón de ~4,0–6,5 s que absorbe la sobrecarga real de la
  sesión: navegaciones, tipeo por tecla, screenshot, hydration).
- **S10 motion-graphics**: un único acento — el **sello de confirmación**
  (anillo que se dibuja + check + doble pulso + línea de sello, en el cian
  de la demo) — entra con el cue `motion("confirm")` cuando aparece el
  pase, en una posición estática y pasiva de la config (captura x≈890,
  y≈520): a la derecha de la columna del ticket, por debajo del resumen
  lateral. Nada de garnish: es el único elemento de motion-graphics del
  film y el último rótulo le cede su carril justo antes de que entre.
- **S11 sin rebote de scroll**: el header de la demo se auto-oculta al
  bajar y solo vuelve al subir — por eso el film nunca vuelve arriba. Cada
  página se recorre **una sola vez hacia abajo** y las escenas cambian por
  **corte de ruta** (`goto`: servicios → bar → reservar), no subiendo al
  header. En la reserva, el click de confirmar usa el scroll mínimo nativo
  del click (hacia abajo) y un último reposo eased encuadra el ticket de
  punta a punta; cero movimiento hacia arriba en todo el metraje.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Consultá servicios y precios | ~3,0 s | `/servicios/`: portada ("Lavados con precio a la vista") con los precios por tamaño asomando; **un descenso** hasta **"Elegí el lavado según el estado del auto"** y su grilla de tres niveles con precios finales ($ 18.500 / $ 32.900 / $ 58.900), en reposo ~1,6 s. El poster se toma acá: grilla con precios, nunca frame negro. Al reposo le sigue el corte de ruta, sin volver arriba. |
| 02 | Explorá la carta del bar | ~2,8 s | Corte a `/bar/`: hero con la carta y **un descenso** hasta **"Espresso doble"** y el resto de la carta de la barra, en reposo ~1,65 s (S9: el café se lee). Luego corte directo a la reserva desde el reposo. |
| 03 | Probá la reserva simulada | ~7,7 s | Corte a `/reservar/`; la isla `LavadoBooking` hidratada. **Un descenso** al flujo y cuatro acciones con beat propio: **"Camioneta o SUV"** → **"Elegir el lavado"** (el total se recalcula en vivo) → **"Elegir el turno"** → slot **"Martes 21 11:30"** → datos dummy **"Ana Gomez" / "11 1234 5678" / "AB 123 CD"** tipeados en cámara → **"Confirmar y ver mi pase"**. El click usa el scroll mínimo nativo (hacia abajo) y el ticket **"Tu pase"** con el estado **"Reservado (demo)"** queda encuadrado de punta a punta tras el reposo final, sin que ningún rótulo le pise la cola. El sello anima ~2,6 s y el pase descansa legible ~2,7 s antes del cierre (T8: el tiempo extra vive en el contenido, no en un ticket congelado). |
| ✦ | Sello de confirmación (S10) | ~2,6 s + fade | Con el ticket en pantalla: anillo cian que se dibuja, check, doble pulso y línea de sello en la zona muerta a la derecha del pase; celebra, descansa y se retira antes del cierre. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: ~19,7 s. |

El label **01** vive desde el frame 0 (parte del thumbnail social, como en el
piloto); 02 y 03 entran con su beat. Los 5 taps (Camioneta, Elegir el
lavado, Elegir el turno, el turno 11:30, Confirmar) caen con rip de cursor +
doble anillo cian clavado a la coordenada real del click; las escenas
cambian por corte de ruta, así que no hay rips de navegación (S11). Los
rótulos 01–03 cortan su ventana antes del siguiente cue como siempre, y el
03 además le cede el carril al sello de confirmación: entra el acento, no
conviven. Los datos del formulario son de prueba, locales a la sesión de
grabación; **no se toca WhatsApp** en ningún paso.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con placeholders que
inyecta el recorder: device 1088px (barra + pill `esquinabrillo.demo`),
`@@STEPS_HTML@@` (rótulos 01–03), `@@RIPS_HTML@@@@MOTION_HTML@@` (cada tap
medido + los fragmentos `.mg` del sello cuando la demo declara `motion`) y
el cierre con `@@CTA_AT@@`. La paleta, la pill, el rango de film y el
diseño del acento vienen de la config de la demo
(`scripts/demo-videos/lavadero.mjs`), no del template; sin `motion` el host
no renderiza ningún acento y las demás demos quedan byte a byte iguales. La
duración probeada del clip recortado es el ground truth de todos los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] lavadero [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/lavadero.mjs` (`goto/begin/mark/motion/
  tap/poster/smoothScroll/scrollOffsetOf`); una demo nueva aporta solo sus
  rutas, cues y —si quiere— su `filmRange` y `motion`.
- **--dry-run**: captura + matemática de cues + recorte + proyecto HyperFrames
  + `hyperframes check --strict --json` con 0 errores. Deja el proyecto
  renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, **18–20 s para este piloto** — el gate compartido de las
  demás demos sigue en 10–18 s) + faststart verificado átomo a átomo (moov
  antes de mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23.
  Salida: `apps/wm-portfolio/public/media/lavadero-recorrido.mp4` + `.webp`.

Checks sin navegador ni video (preparación, T7):
`node --test scripts/demo-videos/lavadero.test.mjs` — corre la captura
sobre un recorder falso con reloj virtual y geometría fixture, y asserts
S8–S11: duración 18–20, beats legibles, cero scroll hacia arriba, cortes de
ruta, ticket encuadrado y el cue del sello.

Requisitos para grabar: preview del sitio en 4321, Chrome del sistema (el
bundled de Playwright no pinta frames de video en headless),
`TMPDIR=/var/tmp`. **Todavía sin capturar ni renderizar** (S14): pendiente
de luz verde para el T8.

## Integración

La card de lavadero en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El test
`tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough por
demo con video: poster, `src=null` y `paused` antes del click "Ver recorrido",
`muted+playsinline+controls` tras el click, pausa fuera del viewport y
arranque manual con movimiento reducido.
