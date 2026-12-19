# Design system — webmaster-studio (sincronizado 2026-12-11)

Fuentes leídas (15): `packages/webmaster-kit/styles/tokens.css` (firma base; copia byte-idéntica en `apps/wm-{arquitectura,arquitectura-premium,concesionario,estetica,inmobiliaria,lavadero,lavadero-premium,portfolio,universidad}/src/styles/tokens.css`) y los overrides propios de cada familia en su `global.css`: `apps/wm-lavadero-premium` (`.gg-*`, GLOSS & GLASS), `apps/wm-arquitectura-premium` (`.vt-*`, ESTUDIO VETA), `apps/wm-inmobiliaria-premium` (`.button-*`/`.hero-*`, tema Tailwind claro), `apps/wm-locales-catalogo` (`.wm-*` redefinidos en claro, TELAR), `apps/wm-tiendas-ecommerce` (`.wm-*` redefinidos en tinta, TRAMA).

Síntesis: primero el kit base, luego el override distinto de cada familia. Valores idénticos en varias fuentes se deduplican nombrando todas en una sola fila.

## Colores

### Kit base (`--wm-*`/`@theme`, 10 copias idénticas)

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--wm-bg` | `#0e1a1c` | fondo de página | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `--wm-fg` | `#e9f0ec` | texto principal | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `--wm-accent` | `#ff6b4a` | acento, CTAs, selección, foco | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `--color-muted` | `color-mix(in oklab, var(--wm-fg) 62%, var(--wm-bg))` | texto secundario | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `--color-line` | `color-mix(in oklab, var(--wm-fg) 16%, var(--wm-bg))` | bordes y divisores | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `--color-soft` | `color-mix(in oklab, var(--wm-accent) 16%, var(--wm-bg))` | superficie suave (chip) | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |

### GLOSS & GLASS — lavadero-premium (`:root` propia + literales)

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--gg-copper` | `#d08a3e` | acento cobre: botones, reglas, bordes `border-top` | `apps/wm-lavadero-premium/src/styles/global.css` |
| `--gg-chrome` | `#e2e4e7` | color del coche en el configurador SVG | `apps/wm-lavadero-premium/src/styles/global.css` |
| `--gg-aqua` | `#83cbd0` | tinte del panel "wash & sip" | `apps/wm-lavadero-premium/src/styles/global.css` |
| `--gg-rule` | `#d08a3e55` | hairline cobre translúcido | `apps/wm-lavadero-premium/src/styles/global.css` |
| `#101114` | fondo base (body: `radial-gradient(... #d08a3e09, transparent 45%), #101114`), header `#101114ed`, texto sobre botón | `apps/wm-lavadero-premium/src/styles/global.css` |
| `#edb777` | hover del botón cobre | `apps/wm-lavadero-premium/src/styles/global.css` |
| `#f2ede5` | texto marfil (ghost hover, tour number) | `apps/wm-lavadero-premium/src/styles/global.css` |
| `#e6b47d` / `#e4b17a` | precios y totales cobre claro (`.gg-tag`, `.gg-price`, `.gg-total dd`) | `apps/wm-lavadero-premium/src/styles/global.css` |
| `#d4b594` | kicker y leyendas de opción | `apps/wm-lavadero-premium/src/styles/global.css` |
| `#bcb9b5` / `#ded9d2` / `#d6c9b9` / `#c8b9a8` | textos secundarios cálidos | `apps/wm-lavadero-premium/src/styles/global.css` |
| `#0c0d10` / `#171310` / `#131417` / `#34271c` | footer, bar page, tour card, hotspot activo | `apps/wm-lavadero-premium/src/styles/global.css` |

### ESTUDIO VETA — arquitectura-premium (`:root` propia)

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--vt-ink` | `#14110d` | tinta: fondo de la escena hero y del ink del botón | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--vt-bone` | `#efe9dc` | hueso: texto principal, hairlines derivados | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--vt-brass` | `#d9a441` | latón: acento, reglas, precios, índices | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--vt-line` / `--vt-rule` | `color-mix(in oklab, var(--vt-bone) 16%, transparent)` | hairline base | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--vt-rule-strong` | `color-mix(in oklab, var(--vt-bone) 30%, transparent)` | hairline reforzado (hover, losa) | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--vt-dim` | `color-mix(in oklab, var(--vt-bone) 62%, var(--vt-ink))` | texto secundario | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--vt-accent-soft` | `color-mix(in oklab, var(--vt-brass) 12%, transparent)` | suave de acento | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--vt-brass-soft` | `color-mix(in oklab, var(--vt-brass) 18%, transparent)` | hairline de latón (ticket, stage share) | `apps/wm-arquitectura-premium/src/styles/global.css` |

### Inmobiliaria premium (`@theme` Tailwind, tema claro)

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--color-ivory` | `#f4f1ea` | fondo de página | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `--color-sand` | `#e7e1d5` | fondo de media de propiedad | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `--color-ink` | `#14130f` | tinta de texto y botón, hero oscuro | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `--color-brass` | `#a8834b` | acento latón: CTAs, foco, selección | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `--color-moss` | `#2f3a2c` | hover de botones | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `#e9e4d8` | fondo del mapa | `apps/wm-inmobiliaria-premium/src/styles/global.css` |

### TELAR — locales-catalogo (`:root` propia, claro)

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--wm-bg` | `#faf6ee` | fondo papel | `apps/wm-locales-catalogo/src/styles/global.css` |
| `--wm-fg` | `#1e1b16` | tinta principal (también fondo de botón/nav activa) | `apps/wm-locales-catalogo/src/styles/global.css` |
| `--wm-accent` | `#a34a24` | terracota: enlaces, foco, kicker, studio pill | `apps/wm-locales-catalogo/src/styles/global.css` |
| `--wm-soft` | `#f1e9d8` | superficie suave (badge, th de tabla, swatch) | `apps/wm-locales-catalogo/src/styles/global.css` |
| `--wm-line` | `rgba(30, 27, 22, 0.16)` | bordes | `apps/wm-locales-catalogo/src/styles/global.css` |
| `--wm-muted` | `rgba(30, 27, 22, 0.66)` | texto secundario | `apps/wm-locales-catalogo/src/styles/global.css` |
| `.wm-badge--low` | fondo `#f6d9c8`, borde `--wm-accent`, texto `#7c3517` | badge de stock bajo | `apps/wm-locales-catalogo/src/styles/global.css` |
| `.wm-badge--out` | fondo `#e8e2d5`, texto `#6d675c` | badge agotado | `apps/wm-locales-catalogo/src/styles/global.css` |
| `#fff` / `#fff8` | tarjetas blancas, fondo de nav pill | `apps/wm-locales-catalogo/src/styles/global.css` |

### TRAMA — tiendas-ecommerce (`:root` propia, tinta)

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--wm-bg` | `#14110f` | fondo tinta | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `--wm-fg` | `#f4efe4` | texto hueso (también fondo de botón nav activa) | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `--wm-accent` | `#ff4d6d` | rosa urbano: CTAs, marquee, footer/header 2px, foco | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `--wm-soft` | `#221d1a` | superficie suave (cards, líneas de carrito, toast) | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `--wm-line` | `rgba(244, 239, 228, 0.18)` | bordes | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `--wm-muted` | `rgba(244, 239, 228, 0.68)` | texto secundario | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `#0006` / `#0007` / `#0008` | fondos translúcidos de nav pill, badge, th de tabla | `apps/wm-tiendas-ecommerce/src/styles/global.css` |

## Tipografía

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--wm-font-display` | `"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif` | titulares (kit) | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `--wm-font-body` | `"Manrope", ui-sans-serif, system-ui, sans-serif` | texto y controles (kit) | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `--vt-serif` | `var(--wm-font-display), "Iowan Old Style", Georgia, serif` | display editorial VETA: peso 400, `letter-spacing -0.01em`, `line-height 1.02`, sin uppercase | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--vt-sans` | `var(--wm-font-body), ui-sans-serif, system-ui, sans-serif` | cuerpo VETA, `line-height 1.65`/`1.7` | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `--font-sans` | `"Inter Tight", "Avenir Next", "Segoe UI", ui-sans-serif, system-ui, sans-serif` | cuerpo inmobiliaria premium | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `--font-serif` | `"Iowan Old Style", "Baskerville", "Times New Roman", ui-serif, Georgia, serif` | display inmobiliaria premium (`.wm-display`) | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `--wm-font-display` (gg) | usa la del kit con fallback `Georgia, serif`; peso 400, `letter-spacing -0.045em`, `line-height 1.06`, `text-wrap: balance`, sin uppercase; hero `clamp(4rem, 9.4vw, 9.5rem)` `line-height 0.93` | `apps/wm-lavadero-premium/src/styles/global.css` |
| `--wm-font-display` (TELAR) | `Georgia, "Times New Roman", serif`; `.wm-display` peso 600, `line-height 1.05`, `letter-spacing -0.01em` | `apps/wm-locales-catalogo/src/styles/global.css` |
| `--wm-font-body` (TELAR/TRAMA) | `system-ui, -apple-system, "Segoe UI", sans-serif`; cuerpo `line-height 1.6` | `apps/wm-locales-catalogo/src/styles/global.css`, `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `--wm-font-display` (TRAMA) | `Impact, "Arial Narrow", "Franklin Gothic Medium", sans-serif`; `.wm-display` uppercase, `letter-spacing 0.02em`, `line-height 0.95`; hero `clamp(3rem, 8vw, 6rem)` | `apps/wm-tiendas-ecommerce/src/styles/global.css` |

Escalasclamp puntuales: `.vt-head__title` `clamp(2.4rem, 6vw, 4rem)`; `.vt-section__title` `clamp(2.1rem, 5vw, 3.4rem)`; `.vt-number__value`/`.vt-price` `clamp(1.8rem, 4vw, 2.6rem)`; `.gg-page-head h1` `clamp(2.9rem, 6.3vw, 6.4rem)`; `.gg-hero h1` `clamp(4rem, 9.4vw, 9.5rem)`; TELAR hero `clamp(2.6rem, 6vw, 4.6rem)`; TRAMA hero `clamp(3rem, 8vw, 6rem)`.

## Espaciado y radio

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--wm-radius` | `0.75rem` | radio base (kit, 10 copias; TELAR lo redeclara igual) | `packages/webmaster-kit/styles/tokens.css`, `apps/wm-locales-catalogo/src/styles/global.css` |
| `--wm-radius` (TRAMA) | `0.9rem` | radio base propio | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `--radius-wm` / `--radius-wm-lg` | `var(--wm-radius)` / `calc(var(--wm-radius) * 1.8)` | radios Tailwind (premium gg los anula: `main .rounded-wm-lg { border-radius: 0 }`) | `packages/webmaster-kit/styles/tokens.css` |
| `border-radius: 999px` | pill universal: `.wm-btn`, `.wm-chip`, `.wm-live-dot`, nav pill (TELAR/TRAMA/inmobiliaria), `.map-pin`, skip-link | todas las fuentes |
| `border-radius: 0` | premium gg y VETA: botones, cards, chips, hotspots y opciones sin radio | `apps/wm-lavadero-premium/src/styles/global.css`, `apps/wm-arquitectura-premium/src/styles/global.css` |
| `.wm-btn` (TRAMA) | `border-radius: 0.7rem`; `.wm-badge` `0.4rem`; `.wm-line svg` `0.5rem`; `.wm-qty button` `0.6rem` | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `.hero-search` | `border-radius: 1.5rem` (sm+: `999px`); `.property-media` `1.5rem`; `.map-view` `1.75rem` | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `.wm-hero figure` | TELAR `0.2rem`; TRAMA usa `var(--wm-radius)` con borde 2px accent | `apps/wm-locales-catalogo/src/styles/global.css`, `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `.wm-container` | `max-width: 82rem`, `padding-inline: 1.25rem` / `2.5rem` (sm+) | `packages/webmaster-kit/styles/tokens.css` |
| `.wm-container` (VETA) | `max-width: 78rem` | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `.wm-container` (TELAR/TRAMA) | `width: min(1120px, 100% - 2.5rem)` | `apps/wm-locales-catalogo/src/styles/global.css`, `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `.wm-grid` | `gap: 1.25rem`, columnas `repeat(auto-fill, minmax(240px, 1fr))` | `apps/wm-locales-catalogo/src/styles/global.css`, `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `.vt-section` | `padding-block: 4.5rem` (≥900px: `6.5rem`) | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `.gg-promise` | `padding-block: clamp(5rem, 10vw, 10rem)`; `.gg-page-head` `padding-top: 10rem; padding-bottom: 4rem` | `apps/wm-lavadero-premium/src/styles/global.css` |

## Sombras

El kit base no usa sombras proyectadas: el hairline es `box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--wm-fg) 10%, transparent)` (`.wm-card`) y `inset 0 0 0 1px color-mix(in oklab, var(--wm-fg) 24%, transparent)` (`.wm-btn--ghost`). Las familias premium/claras sí proyectan:

| Token / regla | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `.hero-search` | `box-shadow: 0 25px 50px -12px rgb(0 0 0 / .45)` | bandeja de búsqueda sobre el hero | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `.map-pin` | `box-shadow: 0 4px 12px rgb(20 19 15 / .18)` | pins del mapa | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `.wm-toast` | `box-shadow: 0 12px 32px #000c` | toast "agregado al carrito" | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `.gg-hero::after` | `box-shadow: 0 0 3rem 0.5rem #d08a3e35` | halo del riel de luz cobre | `apps/wm-lavadero-premium/src/styles/global.css` |
| `.gg-car` | `filter: drop-shadow(0 12px 18px #d08a3e24)` | coche del configurador | `apps/wm-lavadero-premium/src/styles/global.css` |
| `.gg-hotspot-dot` | `box-shadow: 0 0 0 4px #d08a3e19` | halo del punto activo | `apps/wm-lavadero-premium/src/styles/global.css` |
| `.gg-btn--ghost` / `.wm-btn--ghost` (gg) | `box-shadow: none` (anula el inset del kit) | `apps/wm-lavadero-premium/src/styles/global.css` |
| `.vt-*` | sin sombras: superficies hairline `border: 1px solid var(--vt-line)` | `apps/wm-arquitectura-premium/src/styles/global.css` |

## Motion

| Token / regla | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--wm-ease` | `cubic-bezier(0.16, 1, 0.3, 1)` | desaceleración natural del kit (sin bounce) | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `--wm-ease-inout` | `cubic-bezier(0.76, 0, 0.24, 1)` | cortina y menú | `packages/webmaster-kit/styles/tokens.css` (+9 copias) |
| `wm-rise` / `wm-fade` | `0.7s` / `0.6s` con `--wm-ease`, `both` | entrada de bloques | `packages/webmaster-kit/styles/tokens.css` |
| `wm-line-in` | `0.9s var(--wm-ease)`, delay `calc(var(--wm-line-index, 0) * 90ms + 220ms)` | máscara de titular línea por línea | `packages/webmaster-kit/styles/tokens.css` |
| `.wm-curtain` | `transform 560ms var(--wm-ease-inout)`; barra `wm-bar 900ms`; idle sin transición | transición entre rutas | `packages/webmaster-kit/styles/tokens.css` |
| `.wm-btn` | `transform/filter 220ms var(--wm-ease)`; hover `translateY(-2px)` + `brightness(1.06)` | CTA | `packages/webmaster-kit/styles/tokens.css` |
| `.wm-header` | `transform 480ms var(--wm-ease)`, fondo `400ms linear` | header que se esconde al scrollear | `packages/webmaster-kit/styles/tokens.css` |
| `.wm-menu` | `clip-path 560ms var(--wm-ease-inout)` + visibilidad retardada | menú móvil | `packages/webmaster-kit/styles/tokens.css` |
| `wm-ticket-print` / `wm-stamp` / `.wm-ticket-bar` | `900ms` / `520ms` delay `700ms` / `900ms` delay `300ms`, con `--wm-ease(-inout)` | ticket de conversión | `packages/webmaster-kit/styles/tokens.css` |
| `wm-pulse` | `1.8s ease-out infinite` (scale .6→2.6, fade) | punto "en vivo" | `packages/webmaster-kit/styles/tokens.css` |
| `--vt-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | easing propio de VETA | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `.vt-card` / `.vt-model__stage` / `.vt-hotspot` | transiciones de color/borde `0.25s–0.35s var(--vt-ease)`; stage `0.6s`; hover card `translateY(-2px)` | `apps/wm-arquitectura-premium/src/styles/global.css` |
| `.gg-btn` / `.gg-reveal` / `.gg-tour-card img` | `background/color/border 200ms ease`; reveal `220ms`; imagen `filter 400ms ease` | `apps/wm-lavadero-premium/src/styles/global.css` |
| `step-in` (inmobiliaria) | `.65s cubic-bezier(.16,1,.3,1)`: `translateY(24px)` + `blur(8px)→0` | copy de cada paso del hero | `apps/wm-inmobiliaria-premium/src/styles/global.css` |
| `wm-toast-in` / `wm-bump` (TRAMA) | `.28s ease-out` (sube .75rem) / `.45s cubic-bezier(.2,.9,.3,1.35)` (scale 1.35 en 35%) — único bounce del sistema; solo bajo `prefers-reduced-motion: no-preference` | toast y contador de carrito | `apps/wm-tiendas-ecommerce/src/styles/global.css` |
| `prefers-reduced-motion` | kit+gg+TELAR+TRAMA: animaciones/transiciones a `.001ms` (gg: `animation/transition: none`), `scroll-behavior: auto`, `.wm-lines` sin transform; VETA lista explícita sin transición ni hover-transform; TRAMA anima solo con movimiento habilitado | todas las fuentes |

## Reglas de componentes (firma)

### Kit base `.wm-*` (10 copias idénticas)

- `.wm-btn`: pill `999px`, uppercase, un solo acento por pantalla; `.wm-btn--ghost` con hairline interior. `.wm-card`: superficie `fg 4%` + hairline `fg 10%`.
- `.wm-kicker`: `0.7rem`, `letter-spacing 0.28em`, uppercase, regla de acento `2rem × 1px` antes. `.wm-display`: uppercase, `line-height 0.92`, `letter-spacing -0.015em`.
- `.wm-grain`: overlay SVG `feTurbulence` `opacity: 0.09` `mix-blend: overlay`; `.wm-vignette`: radial transparente 40% → bg 80%. `.wm-grade`: `contrast(1.08) saturate(0.8) brightness(0.94) sepia(0.04)`.
- Foco visible: `outline 2px accent + 3px offset`. Selección: accent sobre bg.

### GLOSS & GLASS (`.gg-*` + re-skin de `.wm-*`)

- Botones cuadrados cobre (`min-height 3.25rem`, `border 1px --gg-copper`, texto `#101114`); ghost con borde `#f2ede560` sobre `#10111440`; hover `#edb777` sin transform ni filter (anula el del kit). `.gg-btn::after` añade "↗".
- Cards sin radio ni sombra: `border-top: 1px solid var(--gg-copper)` + gradiente sutil `linear-gradient(145deg, #d08a3e0c, #f2ede503 70%)`. Nav sin pill: enlaces planos, subrayado cobre de `1px`.
- `.gg-page-head::before`: marca de agua "G / G" a `clamp(8rem, 25vw, 24rem)` en `#d08a3e08`. `.gg-hero::after`: riel de luz vertical cobre a la derecha. Footer: radial cobre sobre `#0c0d10`.
- Configurador: `.gg-stage` (aspect 16/10, gradientes cobre), `.gg-option` con `:has(input:checked)` borde cobre, `.gg-summary` sticky con `border-top 2px cobre`. Hotspots ≥44px; `accent-color: var(--gg-copper)`.

### ESTUDIO VETA (`.vt-*` + re-skin de `.wm-*`)

- `.wm-display` pasa a serif editorial sentence-case (`line-height 1.02`); `.wm-kicker` `0.68rem` `letter-spacing 0.22em` con regla latón `2.25rem`. `.wm-container` `78rem`.
- Botones rectos: `border 1px --vt-brass`, fondo latón o transparente, `min-height 3rem`, `letter-spacing 0.14em`; cards/superficies hairline `--vt-line` sin radio (`color-mix(bone 3%)`).
- Grillas editoriales: `.vt-grid`/`.vt-numbers` con `gap: 1px` sobre fondo `--vt-line` (tabla hairline); `.vt-step`/`.vt-obras__row` filas con borde inferior; `.vt-cta` con `border-top 2px latón`.
- Maqueta 3D CSS: `.vt-model__stage` `rotateX(58deg) rotateZ(-32deg)`, `perspective: 1100px`; rooms `translateZ`, hotspots contra-rotados `rotateZ(32deg) rotateX(-58deg)`; antes/después `.vt-compare` con range oculto y divisor latón.

### Inmobiliaria premium (tema claro, `.button-*`/`.hero-*`)

- `.button-brass` / `.button-ink`: pill `999px`, hover a `--color-moss`. `.hero-walk`: scroll-narrativo de `550svh` sobre fondo `--color-ink` con viñeta radial + gradiente.
- `.hero-search`: bandeja `48rem` translúcida (`rgb(244 241 234 / .96)`, `blur(12px)`). `.property-media`: `aspect-ratio 4/3`, radio `1.5rem`, fondo `--color-sand`. `.favorite-button` blanco translúcido con corazoncito relleno en `--color-brass`.
- Grano propio `.grain::after` (`opacity: .07`). Foco: `outline 3px brass + 4px offset`; `accent-color: brass` en ranges.

### TELAR y TRAMA (catálogos `.wm-*` autónomos)

- Ambos redefinen `.wm-*` sin capa sobre la paleta propia: header sticky translúcido (`blur(12px)`, borde inferior — TELAR `1px --wm-line`, TRAMA `2px accent`), nav pill con `[aria-current]` invertido (TELAR fg sobre bg; TRAMA accent sobre tinta), `.wm-card` con borde `--wm-line` (fondo `#fff` TELAR / `--wm-soft` TRAMA), `.wm-grid` auto-fill 240px, `.wm-footer` con borde superior.
- TELAR: botón pill tinta-sobre-papel (`999px`, peso 700); badges de stock (low/out); `.wm-studio` pill terracota que se invierte al hover; tablas hairline con `th` en `--wm-soft`.
- TRAMA: `.wm-display` Impact uppercase; `.wm-strip` marquee entre reglas 2px accent; `.wm-bag` con contador `.wm-cartcount` accent y bump; `.wm-toast` fijo con `border-top 3px accent`; radios duros (`.wm-btn` `0.7rem`, badge `0.4rem`); botón pill accent con texto tinta.
- Ambos: foco `outline 3px accent + 2px offset`, targets táctiles ≥44px, `scroll-behavior: smooth` (auto con movimiento reducido).

- Grano kit (`opacity: 0.09`) vs premium gg/VETA (sin grano propio; inmobiliaria `0.07`): el grano es la firma de foto, no de las ediciones editoriales.
