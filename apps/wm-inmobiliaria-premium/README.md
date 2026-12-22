# Estudio Real State · Demo 06

Explorador inmobiliario de ocho propiedades ficticias. La portada abre con Casa Laguna y da acceso al catálogo, al recorrido fotográfico y al estudio conceptual del terreno. Las fichas permiten comparar escenarios económicos y preparar un resumen de visita para imprimir.

## Ejecución local

Desde la raíz del repositorio, con las dependencias del monorepo instaladas:

```sh
pnpm --filter wm-inmobiliaria-premium run dev
```

Abrir [la portada](http://127.0.0.1:3033/), [el índice](http://127.0.0.1:3033/propiedades/?view=index) o [Casa Laguna](http://127.0.0.1:3033/propiedades/casa-laguna-nordelta/). La compilación independiente usa `/`. La integrada mantiene la base `/demos/inmobiliaria-premium/`.

## Verificación

Detener el servidor de desarrollo antes de compilar. Ambas compilaciones escriben en `dist/`; las pruebas esperan la integrada.

```sh
pnpm --filter wm-inmobiliaria-premium run check
pnpm --filter wm-inmobiliaria-premium run build
WM_DEPLOYMENT=1 pnpm --filter wm-inmobiliaria-premium run build
pnpm --filter wm-inmobiliaria-premium run test:e2e
```

Playwright inicia `tests/static-server.mjs` en `127.0.0.1:3033`. `PREMIUM_E2E_PORT` cambia el puerto y `E2E_ARTIFACT_DIR` cambia el destino de las evidencias. Las pruebas móviles emulan pantalla y entrada táctil en Chromium.

| Archivo en `tests/e2e/` | Cobertura |
| --- | --- |
| `storefront.spec.mjs` | Portada, búsqueda, ocho rutas, filtros, mapa, favoritos, imágenes locales, teclado y movimiento reducido. |
| `detail-tour.spec.mjs` | Navegación repetida, galería, estaciones, guía, gestos, ampliación y simulaciones. |
| `solar-lot.spec.mjs` | Plano estático, escala, comparación de píxeles, controles de cámara, horarios, carga diferida y pérdida de WebGL2. |
| `evaluation.spec.mjs` | Historial, comparación, favoritos entre pestañas, almacenamiento bloqueado, redondeos, validación, privacidad e impresión. |

## Navegación y datos

- Astro genera páginas estáticas. Las islas React manejan las interacciones. GSAP y ScrollTrigger coordinan el recorrido de portada en escritorio, y Flip anima el cambio de orden. Los enlaces funcionan con navegación normal y transiciones nativas donde estén disponibles. Las fuentes Instrument Serif y Manrope se sirven localmente.
- El catálogo lee `op`, `type`, `amb`, `q`, `sort`, `favs` y `view` desde la URL. Ejemplo: `/propiedades/?type=Casa&q=Laguna&view=index`. El mapa es una ilustración SVG local con zonas separadas para Buenos Aires y Patagonia. Las posiciones son esquemáticas.
- Los favoritos se guardan en `localStorage` bajo `estudio-real-state:favorites:v1`. Solo se aceptan identificadores del catálogo. Si el navegador impide guardar, la interfaz lo indica.
- La comparación admite hasta tres propiedades. La selección, los escenarios, la evaluación y la visita permanecen en memoria durante la consulta. La impresión nativa muestra solo el resumen. No hay envío de formularios, contactos reales, cuentas, analítica ni servicios remotos.

## Fotografías y escala

`src/data/asset-manifest.json` registra procedencia, autores, licencias, transformaciones, dimensiones, peso y SHA-256. `static/images/` contiene 36 derivados WebP de 12 fotografías de Wikimedia Commons y Pexels. La página `/creditos/` reúne las atribuciones. `hero-villa-pool` abre la portada y la galería de Casa Laguna. `laguna-pool` identifica su tarjeta del catálogo.

Astro publica `static/` para que `src/pages/404.astro` genere la página de error de Estudio. `public/404.html` y `src/components/ui/` son copias de referencia exigidas por `scripts/deployment.test.mjs` y no forman parte de la interfaz publicada.

Las fotografías ilustran espacios distintos. Las cinco estaciones de Casa Laguna son Llegada, Living, Cocina, Galería y pileta, y Atardecer. Se recorren con miniaturas, flechas, deslizamiento o guía opcional. La ampliación conserva la estación. Las imágenes fijas no forman una panorámica de 360°.

La maqueta Three.js se carga al acercarse al visor. Se dibuja bajo demanda y se suspende al salir de la vista. Permite girar con el puntero o las flechas, usar `+` y `−` para el zoom y `Inicio` para restablecer la cámara. El plano SVG está disponible desde el HTML inicial y conserva los controles si falla WebGL2. Con movimiento reducido se mantienen los controles manuales.

| Propiedad | Superficie de terreno publicada | Rectángulo conceptual |
| --- | ---: | ---: |
| Casa Laguna | 900 m² | 22 × 41 m = 902 m² |
| Pilar del Este | 1.200 m² | 30 × 40 m = 1.200 m² |
| Villa La Angostura | 5.000 m² | 62 × 80 m = 4.960 m² |

Los cuadrados de 100, 200 y 300 m² permiten comparar escala en los dos terrenos. No definen un proyecto ni capacidad constructiva. `src/lib/daylight.ts` comparte un modelo cualitativo entre plano, maqueta y curva solar: norte hacia el fondo, calle al sur, invierno de 08:00 a 18:00 y verano de 06:00 a 20:30. La orientación y las alturas son ilustrativas. La simulación carece de ubicación y fecha verificadas para uso profesional.

## Cálculos locales

Las fórmulas están en `src/lib/experiences.ts`; `src/lib/scenarios.ts` valida las entradas y prepara las comparaciones. Fijar A conserva una referencia mientras B cambia con los campos. La diferencia es B menos A.

- **Tasación:** superficie publicada o editada × base por tipo × factor de zona, redondeada al dólar. Casa Laguna inicia en 320 m² y USD 906.240.
- **Crédito:** cuota fija sobre el precio de venta menos la entrada. Con tasa cero se divide el capital entre los meses. El escenario inicial de Casa Laguna usa 30 % de entrada, 8 % anual y 20 años: USD 3.981 mensuales.
- **Alquiler:** la base inicial proviene del importe mensual publicado, convertido a USD y redondeado si corresponde. Se multiplica por 0,0045 y se redondea al dólar antes de convertir a ARS con la equivalencia ficticia de 1.200 ARS por USD. Por eso la referencia puede quedar muy por debajo del alquiler publicado.
