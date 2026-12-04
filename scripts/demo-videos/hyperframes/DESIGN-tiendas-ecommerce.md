# Tiendas ecommerce · TRAMA — stock → carrito → envío/retiro → checkout Mercado Pago/MODO

Recorrido de la demo real de la tienda online de ropa urbana, mudo, 1152x720,
H.264 + faststart, 10–16 s, MP4 + poster webp ≤ 2 MB. Décimo integrante del linaje
compartido del piloto Concesionario: **una sola captura desktop continua** con
clicks reales, montada en el host compartido `walkthrough-host.html`
(browser-device-stage del piloto + rips inline de `press-ripple` + cierre
`cta-close`), con la paleta de la demo: el negro cálido de TRAMA (`#14110f`)
con tinta marfil `#f4efe4` y acento coral `#ff4d6d` (los mismos valores que
publica el catálogo). **Todo el film se graba con `reducedMotion: reduce`**
(regla del piloto), sin emulación de preferencia en ningún beat. No hay estados
fabricados: la disponibilidad por variante la pinta la propia ficha al marcar el
talle, el carrito vive en `localStorage` del navegador y el checkout es la
simulación local de la demo ("Sin cargo, envío, retiro ni correo real."). El
correo tipeado en cámara es el de prueba que sugiere la propia demo
(`compra@example.com`, su placeholder y su ayuda: "No se guarda ni se envía.").
Nunca se toca WhatsApp ni el botón de descarga del comprobante.

## Flujo

| # | Beat | Presupuesto | Qué se ve |
|---|------|-------------|-----------|
| 01 | Sumá al carrito con stock real | 0 → 2,75 s | La ficha del **Hoodie con capucha** ($ 78.000, "Precio final, IVA incluido.") con su stock por variante ya pintado ("4 disponibles en esta variante." del par negro/S). El **talle M** marcado en cámara actualiza la disponibilidad en vivo (**"6 disponibles en esta variante."**) y **"Agregar al carrito"** guarda la línea en el navegador: toast **"Agregado a tu carrito"** con "1 × Hoodie con capucha · Negro / M · $ 78.000" y **"Quedan 5 en esta variante."** El poster se toma acá: la ficha con el toast confirmado, nunca frame negro. |
| 02 | Mirá tu carrito en el navegador | 2,75 → 3,87 s | El CTA del propio toast (**"Ver tu carrito"**) lleva a **"Lo que elegiste"**: la línea del hoodie ("Negro · Talle M · $ 78.000 c/u", insignia **"1 u."**), Subtotal **$ 78.000** y **"Seguir al checkout"**. |
| 03 | Pagá con Mercado Pago o MODO | 3,87 → 10,86 s | **"Revisá tu pedido"**: el Resumen parte en retiro por el local (**"Sin costo"**, Total $ 78.000) y **"Envío CABA"** elegido en cámara mueve Entrega a **$ 4.900** y Total a **$ 82.900**. Con el correo de prueba tipeado, la **vista previa de Mercado Pago** (la opción marcada por defecto) abre **"Revisá el pago"** con su **"Saldo de prueba"**; "Volver a entrega y pago" regresa y **MODO** elegido en cámara vira el botón a **"Continuar con MODO"**: su vista previa **"Aprobación en la billetera"** ("Solicitud local · Sin cargo") se completa con **"Simular aprobación con MODO"** — **"Simulación completada"**, referencia **TR-xxxx**, Medio de pago **"MODO (aprobación local)"**, Modalidad **"Envío CABA"**, Total **$ 82.900** y el aviso "No se hizo ningún cargo ni se generó un envío." a la vista. |
| 04 | Cierre | últimos 2,5 s | Cierre de marca S6, tapa la cola de la captura (modelo del piloto): línea **"webmaster studio."** aterrizando por palabra con el punto final en el acento del header del portfolio (#ff6b4a) y, abajo, el subtítulo **"Pide tu demo ahora"** — sin cápsula ni botón. Film total: 13,36 s probeados (el cierre tapa los últimos 2,5 s, de 10,86 s al final). |

El label **01** vive desde el frame 0; 02 y 03 entran con su beat. Los 10 taps
(talle M, Agregar al carrito, Ver tu carrito, Seguir al checkout, Envío CABA,
Continuar con Mercado Pago, Volver a entrega y pago, MODO, Continuar con MODO y
Simular aprobación con MODO) caen con rip de cursor + doble anillo coral clavado
a la coordenada real del click (0,70 s, 1,67 s, 2,70 s, 3,82 s, 4,53 s, 6,35 s,
7,05 s, 7,62 s, 8,28 s y 9,02 s); el último deja el comprobante descansado antes
del cierre de los 10,86 s. Ningún dato sale de la sesión: el checkout es estado
local del navegador, el correo es el de prueba de la propia demo y los CTAs de
WhatsApp y la descarga del comprobante no se tocan.

### Movimiento reducido, de punta a punta

Regla del piloto, sin excepciones de beat: **todo el film se graba con
`reducedMotion: reduce`**. Bajo esa preferencia la demo no anima nada: el toast
entra sin animación (su keyframe vive solo bajo `prefers-reduced-motion:
no-preference`) y cada cambio (disponibilidad, carrito, totales, paneles de
pago) es un repaint instantáneo del estado local. No hay rAF ni video hero: la
única motion del film es la mano (clicks y las ruedas de posicionamiento), que
es exactamente la experiencia pública que la demo publica bajo
`prefers-reduced-motion`. Nada de emulación de preferencia, estados forzados ni
claims de animación continua.

## Calentamiento pre-film

La ficha del hoodie es la primera escena y su foto es eager/priority, así que
el calentamiento solo espera las señales de la propia demo: fuentes pintadas,
precio y disponibilidad del par negro/S ("4 disponibles en esta variante.")
hidratados por el script inline de la ficha y foto descodificada; la fila de
acciones queda cómoda en cámara con una rueda real solo si hace falta. La
película arranca con la ficha entera a la vista: nada de swap de imagen ni de
estado en el frame 0.

## Composición

`hyperframes/walkthrough-host.html` — host compartido con `@@CUES@@` que inyecta
el recorder: device 1088px (barra + pill `trama.demo`), `@@STEPS_HTML@@`
(rótulos 01–03), `@@RIPS_HTML@@` (cada tap medido) y el cierre con `@@CTA_AT@@`
(10,86 s). La paleta y la pill vienen de la config de la demo
(`scripts/demo-videos/tiendas-ecommerce.mjs`), no del template. La duración
probeada del clip recortado (13,36 s) es el ground truth de todos los cues.

## Recorder

`node scripts/demo-videos/walkthrough.mjs [--dry-run] tiendas-ecommerce [URL local terminada en /]`

- **Escenas**: `scripts/demo-videos/tiendas-ecommerce.mjs` (`goto/begin/
  mark/tap/poster/hold/holdUntil/smoothScroll`); una demo nueva aporta solo sus
  rutas y cues.
- **--dry-run**: captura + matemática de cues + recorte + proyecto HyperFrames +
  `hyperframes check --strict --json` con 0 errores. Deja el proyecto
  renderizable y la captura cruda en `TMPDIR=/var/tmp`.
- **Modo completo** (ffmpeg/ffprobe en PATH o `HYPERFRAMES_FFMPEG_PATH` /
  `HYPERFRAMES_FFPROBE_PATH`): check 0 errores + `render --strict
  --no-best-effort --quality standard --fps 30` + validación ffprobe (H.264
  mudo 1152x720, 10–16 s) + faststart verificado átomo a átomo (moov antes de
  mdat) + poster webp q83 + tope de 2 MB con un retry a CRF 23. Salida:
  `apps/wm-portfolio/public/media/tiendas-ecommerce-recorrido.mp4`
  (1.340.198 B) + `.webp` (43.268 B): 1.383.466 B entre ambos, dentro del
  presupuesto **sin retry**. El lint del render dejó 2 warnings cosméticas
  (GOP disperso del metraje embebido), permitidas por el contrato.

Requisitos: preview del sitio en 4321, Chrome del sistema, `TMPDIR=/var/tmp`.

## Integración

La card de tiendas ecommerce en la galería se activa (`WALKTHROUGHS` en
`SolutionCard.astro`) solo después de que este render pasa el gate completo;
layout normal de card (el split full-width queda solo para el piloto). El test
`tests/e2e/catalogue-capabilities.spec.mjs` parametriza el walkthrough por demo
con video: poster, `src=null` y `paused` antes del click "Ver recorrido",
`muted+playsinline+controls` tras el click, pausa fuera de viewport y arranque
manual con movimiento reducido.
