# AUTOPISTA · Demo 07

Concesionario ficticio de Webmaster Studio. La portada y las fichas presentan modelos reales con precios, historiales y disponibilidad de ejemplo. El showroom permite explorar una cupé conceptual propia. Las operaciones se simulan en el navegador.

## Revisión local

Desde la raíz del monorepo, con las dependencias del workspace instaladas (Node.js ≥ 22.22 y pnpm ≥ 12):

```sh
WM_DEPLOYMENT=1 pnpm --filter wm-concesionario dev
```

Abre [AUTOPISTA](http://localhost:3021/demos/concesionario/) o el [showroom](http://localhost:3021/demos/concesionario/#showroom). Sin `WM_DEPLOYMENT=1`, `appConfig("concesionario")` usa `/` como base. El enlace de regreso a Webmaster Studio requiere que el portfolio esté montado en `/`. La caché de desarrollo se separa de la de compilación para poder ejecutar `check` y `build` con el servidor activo.

Para recorrer el flujo comercial, busca **Volkswagen Golf** en Usados, abre la ficha y selecciona **Calcular cuota**. Cambia el plazo de 36 a 12 meses. Desde la ficha también puedes simular un turno de 45 minutos y descartarlo desde el pase.

## Dónde se implementa cada función

| Área | Archivos y comportamiento |
| --- | --- |
| Catálogo | `src/content/inventory.ts` contiene las siete unidades y valida los identificadores. `src/content/concesionario.ts` define la agenda, la navegación, las condiciones y los textos legales. |
| Páginas | `src/layouts/Base.astro` y `src/pages/` generan HTML con navegación de Astro. La cabecera, el pie, la consulta y el pase son locales: los componentes anteriores del kit dependían de datos de contacto y enlaces externos. |
| Movimiento | `Cover.tsx` coordina la foto, el precio, la ficha y los indicadores. `StockFilters.tsx` usa Flip y conserva los filtros en memoria durante la navegación interna. `src/lib/motion.ts` carga ScrollTrigger para los elementos visibles y revierte sus efectos al cambiar de página. Se respeta la preferencia de movimiento reducido. |
| Fichas | `AutoSheet.astro`, `Gauge.astro` y `Viewer.tsx` presentan especificaciones, historial parcial y zonas ampliables de una única fotografía por modelo. Las escalas de los indicadores también tienen valores en texto. |
| Favoritos y comparación | `Selection.tsx` comparte `src/lib/selectionStore.ts` entre islas. `src/lib/selection.ts` descarta identificadores inválidos, duplicados y excedentes. El comparador admite dos o tres unidades y distingue datos ausentes de atributos que no corresponden. |
| Operaciones | `CuotaCalculator.tsx`, `TestDriveBooking.tsx` e `Inquiry.tsx` usan el inventario local. Las reglas de cálculo y de generación del pase están en `src/lib/finance.ts` y `src/lib/pass.ts`. |

Las únicas claves de `localStorage` son `autopista:saved:v1` y `autopista:compare:v1`. Contienen listas de identificadores del catálogo. Si el almacenamiento está bloqueado, la selección dura mientras se conserva el documento. La búsqueda, los aportes, las cuotas, las consultas y los turnos permanecen en memoria. Los enlaces entre herramientas solo necesitan `?auto=<id>`; el precio procede siempre del inventario.

La atención simulada sigue el horario publicado de Buenos Aires. Los diez turnos originales son ejemplos independientes, sin mes ni año: «Sábado 24» no sigue a «Jueves 23» en una misma semana. El perfil es ficticio y el código `AU-#####` se deriva de identificadores internos. La consulta de WhatsApp usa preguntas predefinidas y respuestas locales, sin envío ni enlace a terceros.

## Comprobar una cotización

Las cuotas publicadas en las fichas carecen de anticipo, tasa y plazo asociados. Se conservan como referencias independientes. Los 0 km admiten simulación de entrega y consulta; el catálogo no proporciona condiciones suficientes para calcular sus cuotas.

- **Crédito prendario de usados:** TNA fija ilustrativa del 42%, tasa mensual `i = 0,42 / 12`, plazos de 12, 24, 36 y 48 meses. El control explora del 10 al 60% en pasos de 5. Si el aporte total es inferior al 30%, se informa la diferencia y se omite la cotización. Inicio: 30% y 36 meses.
- **Plan directo:** reserva del 20% y saldo en 3, 6 o 9 cuotas sin interés financiero. El plazo inicial es de 6 cuotas.
- **Entrega:** el aporte del usado se limita al precio. El dinero adicional cubre la parte del anticipo objetivo que falta. El capital es el precio menos ambos aportes. Un excedente se informa por separado, sin prometer una devolución. Cambiar de vehículo restablece la simulación.

Para un capital `P` y `n` períodos, la cuota francesa es `P × i / (1 − (1 + i)⁻ⁿ)`; a tasa cero es `P / n`. La cuota ordinaria se redondea al peso. Los intereses se calculan sobre el saldo sin redondear y la última cuota cancela el remanente. La tabla muestra el capital como diferencia entre saldos redondeados y el interés como diferencia entre pago y capital. Así, las filas suman los totales. Si el redondeo impide amortizar capital en cada vencimiento, se explica el límite de precisión. La operación excluye gastos, seguros e impuestos del crédito.

Ejemplo: Golf 2021 por $12.900.000, referencia mensual de $268.000. Con 30% de anticipo, el capital es $9.030.000. Una entrega de $2.000.000 requiere $1.870.000 adicionales para conservar ese capital.

| Meses | Cuota ordinaria | Última cuota | Intereses | Total con aporte |
| ---: | ---: | ---: | ---: | ---: |
| 12 | $934.460 | $934.461 | $2.183.521 | $15.083.521 |
| 24 | $562.324 | $562.311 | $4.465.763 | $17.365.763 |
| 36 | $445.036 | $445.035 | $6.991.295 | $19.891.295 |
| 48 | $391.057 | $391.095 | $9.740.774 | $22.640.774 |

## Showroom y recursos

`src/components/showroom/coupe.ts` genera la malla a partir de perfiles interpolados, paneles, pasos de rueda, cristales, ópticas y ruedas independientes. Es un diseño original sin marcas, dimensiones comerciales ni modelo externo. `studio.ts` crea el entorno reflectante PMREM, las luces de estudio, la sombra de contacto GLSL, los materiales y la cámara. El punto de entrada para otra geometría es la fábrica `coupe()`; también se deben adaptar los anclajes y encuadres a la nueva carrocería.

`Showroom.tsx` importa el motor cuando la escena entra en pantalla. Se dibuja bajo demanda, con un límite de DPR de 1,25 en modo compacto y 1,75 en escritorio, y un ancho máximo de 2048 píxeles. La cámara admite arrastre horizontal, flechas, `+`, `−` e `Inicio`. Hay cinco vistas, seis pinturas y cuatro componentes seleccionables mediante botones o sobre el modelo. La escena libera sus recursos al desmontarse. Si falla WebGL 2 o la importación, se conservan cinco vistas fijas y la lista de componentes. La recuperación reinicia la cámara y conserva la pintura seleccionada.

`public/garage/` contiene copias WebP locales, versiones pequeñas de 720 px y los renderizados originales `concepto*.webp`. `perfil.webp` es un recorte de la foto del M4 para la portada; `satin.webp` es una textura procedural. `src/lib/media.ts` identifica las ocho fotografías originales. Se redimensionaron, se retiraron metadatos y se ocultaron las matrículas legibles. No se solicitan medios remotos al visitar la demo.

| Archivo | Autor y original de Unsplash | Uso |
| --- | --- | --- |
| `500` | [Oli Woodman](https://unsplash.com/photos/fwYZ3B_QQco) | Fiat 500 de tres puertas; la ficha heredada indica cinco y advierte la diferencia. |
| `golf` | [Martin Katler](https://unsplash.com/photos/7wOJwTbd1MM) | Golf R como referencia visual de la familia Golf. La versión publicada es Trendline. |
| `tucson` | [Duncan Winslow](https://unsplash.com/photos/Xs69Y3k1ru4) | Tucson gris. La ficha indica rojo. |
| `expedition` | [Tim D](https://unsplash.com/photos/5mp2mlab7ZM) | Expedition Max Limited. La versión publicada es XLT. |
| `model-3` | [Charlie Deets](https://unsplash.com/photos/AkgALppFIwo) | Tesla Model 3. |
| `model-y` | [Craventure Media](https://unsplash.com/photos/f9cTLsjnEi0) | Tesla Model Y. |
| `m4` | [Angelica Levshakowa](https://unsplash.com/photos/iazeILPeUkk) | BMW M4 plata. La ficha indica azul. |
| `prueba` | [why kei](https://unsplash.com/photos/8e2gal_GIE8) | Imagen editorial de conducción en Contacto. |

La [licencia de Unsplash](https://unsplash.com/license) permite integrar y modificar las fotografías para uso comercial. No permite venderlas sin una modificación significativa ni compilarlas para replicar un servicio competidor. Los fabricantes no patrocinan la demo.

Avisos en [`public/licenses/`](public/licenses/): Three.js 0.187.0 (MIT), Archivo Variable y Anton de Fontsource 5.3.1 (SIL OFL 1.1) y GSAP 3.15.1 con ScrollTrigger y Flip ([licencia estándar](https://gsap.com/standard-license)). `@types/three` 0.187.0 (MIT) se utiliza en desarrollo.

## Validación

```sh
pnpm --filter wm-concesionario check
pnpm --filter wm-concesionario test
pnpm --filter wm-concesionario build
WM_DEPLOYMENT=1 pnpm --filter wm-concesionario build
node --test scripts/demo-videos/rollout.test.mjs
```

Los dos builds utilizan el mismo `dist/`. El último genera la versión con el prefijo integrado. Las pruebas de cálculo contrastan el valor presente de los pagos del Golf por separado, comprueban los saldos de todos los plazos y ensayan 14.000 combinaciones de importes residuales.

Con el servidor integrado activo y Chromium de Playwright disponible en el workspace:

```sh
pnpm --filter wm-concesionario test:browser
AUTOPISTA_NO_WEBGL=1 pnpm --filter wm-concesionario test:browser catalog selection finance conversion keyboard
```

`AUTOPISTA_URL` permite apuntar a otro servidor con la ruta completa y barra final. Para generar las capturas, define `AUTOPISTA_SHOTS` con una ruta absoluta temporal. El recorrido de navegador comprueba navegación, teclado, gestos táctiles emulados, pérdida de contexto y fallo de carga. Chromium puede utilizar SwiftShader; esta comprobación por sí sola no demuestra aceleración por hardware.
