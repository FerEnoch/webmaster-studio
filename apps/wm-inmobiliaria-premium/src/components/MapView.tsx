import { formatPrice, type Property } from "../lib/properties";
import { propertyHref } from "../lib/paths";

type Props = { items: Property[]; active?: string | null; onHover?: (slug: string | null) => void };

export default function MapView({ items, active, onHover }: Props) {
  return (
    <div role="region" aria-label="Mapa ilustrativo de propiedades" className="map-view">
      <svg viewBox="0 0 500 500" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="estudio-blocks" width="30" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
            <path fill="#e1e3d9" d="M0 0h28v18H0zM0 20h12v18H0zM14 20h14v18H14z" />
          </pattern>
          <pattern id="estudio-hills" width="60" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(-19)">
            <path d="M0 9Q12 3 30 9T60 9" stroke="#87a697" strokeWidth=".8" fill="none"/>
          </pattern>
        </defs>
        <rect width="500" height="500" fill="url(#estudio-blocks)" />
        <path d="M0 0H204L111 174L0 201ZM0 255L33 196L107 231L71 304L110 351L43 382L0 348ZM247 314L255 291L327 317L287 397L239 382Z" fill="#c2d0be" />
        <path d="M0 385Q104 354 150 314T383 189T500 177M-12 46L205 163Q298 221 482 328M212 -5L116 179Q80 250 192 291L484 397M144 402L192 291L346 3M0 135L307 300L362 319L495 310" fill="none" stroke="#fcfaf3" strokeWidth="5"/>
        <path d="M-5 169L325 348L426 352L513 333M6 261Q145 288 240 165T267 -8M377 412L297 313Q225 194 366 173" fill="none" stroke="#b3bdb2" strokeWidth="1.5"/>
        <path d="M303 0C324 27 380 32 343 110L330 159L389 239L462 276L467 306L500 318V0Z" fill="#9cbcc1"/>
        <path d="M297 -14C446 74 327 75 415 205T528 246M357 -5Q395 21 400 75T526 224M448 -7Q414 100 526 184" fill="none" stroke="#b6d3d6" strokeWidth="1.5"/>
        <path d="M18 101L213 207L264 266L364 322L504 271M177 -5Q169 151 231 224L282 329L223 410" fill="none" stroke="#f8f6ea" strokeWidth="3"/>
        <path fill="#c8d7c8" d="M0 390h500v110H0z"/>
        <path fill="url(#estudio-hills)" d="M0 390h500v110H0z"/>
        <path d="M500 399Q438 443 380 423T234 449Q274 449 313 466T287 500H500Z" fill="#9cbcc1"/>
        <path d="M0 390H500" stroke="#f8f7f2" strokeWidth="7"/>
      </svg>
      <span className="map-note">Mapa ilustrativo · Buenos Aires</span>
      <span className="map-note south">Patagonia</span>
      {items.map(p => (
        <a key={p.slug} href={propertyHref(p.slug)} aria-label={`${p.title}, ${formatPrice(p)}`}
          onMouseEnter={() => onHover?.(p.slug)} onMouseLeave={() => onHover?.(null)}
          onFocus={() => onHover?.(p.slug)} onBlur={() => onHover?.(null)}
          className="map-marker" data-highlight={active === p.slug || undefined}
          style={{ left: `clamp(58px, ${p.map[0]}%, 100% - 58px)`, top: `${p.map[1]}%` }}>
          <b>{p.barrio}</b>{p.currency} {p.price.toLocaleString("es-AR")}
        </a>
      ))}
      {items.length === 0 && <span className="absolute inset-0 flex items-center justify-center font-serif text-2xl bg-ivory/80">Sin propiedades para mostrar</span>}
    </div>
  );
}
