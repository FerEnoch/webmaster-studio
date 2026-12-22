import { useEffect, useState, type ReactNode } from "react";
import { area, formatPrice, type Property } from "../lib/properties";
import { roomsFor, solarFor } from "../lib/experiences";
import { imagePath, imageSrcSet, propertyHref } from "../lib/paths";
import FavoriteButton from "./FavoriteButton";
import Icon from "./Icon";

export function Tools({ property, finance }: { property: Property; finance?: boolean }) {
  const href = propertyHref(property.slug);
  return <div className="tools">
    {roomsFor(property.slug) && <a href={`${href}#experiencia`}><Icon name="play" />Recorrido fotográfico</a>}
    {solarFor(property.slug) && <a href={`${href}#terreno`}><Icon name="lot" />Maqueta 3D</a>}
    {finance && <a href={`${href}#simuladores`}>Simuladores <Icon name="upRight" /></a>}
  </div>;
}

type Props = {
  property: Property;
  highlighted?: boolean;
  onHover?: (slug: string | null) => void;
  saved?: boolean;
  preview?: boolean;
  children?: ReactNode;
};

export default function PropertyCard({ property: p, highlighted, onHover, saved, preview = false, children }: Props) {
  const link = propertyHref(p.slug);
  const lot = p.type === "Terreno";
  // Below the hero, upgrade the small static cover when its island approaches the viewport.
  const [fullSize, setFullSize] = useState(!preview);
  useEffect(() => { if (preview) setFullSize(true); }, [preview]);
  return (
    <article data-testid="property-card" data-property-slug={p.slug} className="property-card" data-highlight={highlighted || undefined}
      onMouseEnter={() => onHover?.(p.slug)} onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(p.slug)} onBlur={() => onHover?.(null)}>
      <div className="property-media">
        <a data-property-link href={link} aria-label={`Ver ${p.title}`}>
          <img src={imagePath(p.cover,480)} srcSet={fullSize ? imageSrcSet(p.cover) : undefined} sizes="auto, (max-width: 700px) 94vw, 46vw"
            alt={p.coverAlt} loading="lazy" decoding={preview ? "auto" : "async"} data-cover-image data-local-image
            style={{ viewTransitionName: children ? `photo-${p.slug}` : undefined }} />
        </a>
        <FavoriteButton slug={p.slug} title={p.title} />
      </div>
      <div className="property-name">
        <p>{p.op} · {p.type} · {p.barrio}</p>
        <h3><a href={link}>{p.title} <Icon name="upRight" /></a></h3>
      </div>
      <div className="property-summary">
        <strong>{formatPrice(p)}</strong>
        <span>{area(p.m2)}{lot ? " de terreno" : ` · ${p.amb} amb.`}
          {!lot && p.m2Lote && ` · Lote ${area(p.m2Lote)}`}
        </span>
      </div>
      <div className="property-actions"><Tools property={p} finance={saved} />{children}</div>
    </article>
  );
}
