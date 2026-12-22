# Universidad Alta · Demo 09

Demostración estática de una institución ficticia. No hay inscripción, reserva,
envío de consultas ni almacenamiento de datos personales.

## Revisión local

Desde la raíz del monorepo:

```sh
WM_DEPLOYMENT=1 pnpm --filter wm-universidad dev
pnpm --filter wm-universidad test
pnpm --filter wm-universidad check
WM_DEPLOYMENT=1 pnpm --filter wm-universidad build
```

Con `WM_DEPLOYMENT=1` la aplicación usa la ruta integrada
[localhost:3024/demos/universidad/](http://localhost:3024/demos/universidad/).
Sin esa variable se sirve desde la raíz del puerto 3024.

## Mantenimiento

- `src/content/universidades.ts` contiene el catálogo, los importes en pesos,
  las condiciones de cada beca y los turnos. El simulador y la comparación
  comparten el cálculo de reducción. El turno `vp-4` pertenece a Campus Centro.
- `src/content/curriculum.ts` mantiene los ejemplos por año separados de los
  cinco ejes de cada carrera. Las correlativas solo pueden apuntar a materias
  de la misma carrera y de años anteriores.
- `src/lib/architecture.ts` define las geometrías y la proyección compartida.
  Tras cambiar la maqueta, ejecutar `node apps/wm-universidad/scripts/illustration.mjs`
  para regenerar `public/campus.svg`. Verificar la coincidencia de los controles
  y las estaciones con WebGL habilitado y deshabilitado.
- Los enlaces de admisión admiten un único identificador `carrera` y una
  `modalidad` compatible opcional. No aceptan importes ni turnos por URL.

## Medios

Las cuatro fotografías de `public/images/` son ilustrativas. Se sirven localmente
bajo la [licencia de Unsplash](https://unsplash.com/license):
[biblioteca](https://images.unsplash.com/photo-1498243691581-b145c3f54a5a),
[aulas](https://images.unsplash.com/photo-1519452575417-564c1401ecc0),
[taller](https://images.unsplash.com/photo-1522202176988-66273c2fd55f) y
[estudio](https://images.unsplash.com/photo-1523240795612-9a054b0db644).
La aplicación no carga videos ni fuentes desde servicios externos.
