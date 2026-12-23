# Cómo mostrar las demos del portfolio

**Probaría B en TRAMA antes de volver a grabar las 11 demos.** Una portada muestra cómo se ve la tienda. En tres pasos, quien tiene un local también puede ver cómo su cliente encuentra una remera, elige el talle M y revisa el carrito. Reservaría el video para casos donde importa el movimiento, como girar la maqueta de Estudio VETA.

Es una propuesta: no se eligió ni se publicó ninguna variante. La sección Enfoque queda fuera del cambio.

## Qué costaría llevarlo al sitio

| Alternativa | Qué incluye | Qué hay que mantener | Horas | Total estimado |
| --- | --- | --- | ---: | ---: |
| A · Portadas | Capturas nuevas de las 11 demos y adaptación a los 7 espacios de inicio. Permite comparar rubros de un vistazo. | Reemplazar la imagen cuando cambie la portada. | 6–10 | USD 180–300 |
| B · Tres pasos | Todo lo de A y escenas que el visitante elige a su ritmo en 3 recorridos seleccionados. | Revisar las capturas y los textos de cada paso cuando cambie el recorrido. | 12–20 | USD 360–600 |
| C · Videos a pedido | Grabar y editar 11 clips cortos con portada. Se reproducen solo si el visitante lo pide. | Volver a grabar, editar y comprimir los tramos que cambien. | 24–40 | USD 720–1.200 |

Son alternativas, **no se suman**. Supuesto de cálculo: USD 30/h, no una cotización. Incluyen pruebas en celular y escritorio. No incluyen alojamiento, locución ni cargos de terceros.

**Piloto de B en TRAMA:** 3–5 h / USD 90–150, incluidas si se sigue con B. Compararía A y B en el mismo espacio, con el mismo botón para abrir la demo en vivo. Mediría las aperturas de TRAMA por visitante que vio cada variante. Si los pasos no mejoran esa proporción, me quedaría con A.

## Qué se compara

- **Inicio:** [7 rubros](../apps/wm-portfolio/src/lib/contrapeso.ts), una demo por rubro. La [sección de demos](../apps/wm-portfolio/src/components/contrapeso/DemosSection.astro) usa portadas y videos anteriores. Ya indica `preload="none"` y [la página controla la reproducción](../apps/wm-portfolio/src/pages/index.astro). Sin medir las descargas, no podemos asegurar que la primera carga sea más liviana.
- **`/soluciones/`:** [11 demos](../packages/webmaster-kit/rubros.ts), incluidas las variantes de un mismo rubro. Cada [ficha](../apps/wm-portfolio/src/components/SolutionCard.astro) ya usa una imagen y un enlace a la demo en vivo. Los 7 espacios de inicio salen de esas 11, no son demos adicionales.

Las maquetas usan capturas actuales de `/demos/tiendas-ecommerce/` y, en A, de `/demos/arquitectura-premium/`. Para verlas en esta copia local, abrí los HTML de `design/portfolio-demos/`: `01-portada.html`, `02-pasos.html` y `03-recorrido.html`. C simula el ritmo de un clip con una secuencia de capturas, no con una grabación. Las maquetas no viajan con la rama porque Git ignora `design/`.
