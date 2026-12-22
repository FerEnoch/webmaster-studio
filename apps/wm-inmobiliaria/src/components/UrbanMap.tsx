import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { barrios, type Barrio, type Propiedad } from "../content/inmobiliaria";
import { countText, prices, zones } from "../lib/catalog";
import Icon from "./Icon";

// Diagram in illustration units. Labels and counts represent entire districts.
const shapes: Record<Barrio, [string, number, number]> = {
  "Núñez": ["M176 59 273 13 349 83 293 145 203 119Z", 259, 77],
  "Villa Urquiza": ["M24 164 131 91 203 119 238 209 133 269 61 233Z", 130, 181],
  "Palermo": ["M238 209 293 145 349 83 455 176 383 253 305 286Z", 344, 191],
  "Villa Crespo": ["M133 269 238 209 305 286 233 364 156 339Z", 218, 285],
  Recoleta: ["M383 253 455 176 545 235 502 310 423 316Z", 464, 255],
};

export default function UrbanMap({ selected, list, candidates, select }: {
  selected: string; list: Propiedad[]; candidates: Propiedad[]; select: (zona: string) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const active = zones.find(zone => zone === selected);
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const [, x, y] = active ? shapes[active] : ["", 300, 190];
      const group = svg.current!.querySelector(".districts");
      gsap.to(group, { scale: active ? 1.09 : 1, svgOrigin: "300 190", x: (300 - x) * .12, y: (190 - y) * .12,
        duration: .48, ease: "power3.out", overwrite: "auto" });
      if (active) gsap.from(svg.current!.closest(".urban")!.querySelector(".area-copy"), { x: 18, duration: .38 });
    });
    return () => mm.revert();
  }, [active]);

  // Switching a district replaces the zone filter, while keeping every other constraint.
  const counts = zones.map(name => ({ name, count: candidates.filter(p => p.zona === name).length }));
  return <div className="urban">
    <figure>
      <svg viewBox="0 0 600 390" ref={svg} aria-hidden="true">
        <defs>
          <pattern id="streets" width="48" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(-31)">
            <path d="M0 0H48V36H0Z M24 0V36M0 18H48" fill="none" stroke="#fffdf4" strokeWidth="1.8" />
          </pattern>
          <pattern id="park" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#6e9677" /></pattern>
        </defs>
        <rect width="600" height="390" fill="#e5e5da" />
        <path d="M20 331 180 228 198 262 42 365ZM292 354 344 293 380 321 328 382ZM19 52 100 7 124 47 47 90Z" fill="#b0c7a4" />
        <rect width="600" height="390" fill="url(#streets)" />
        <path d="M307 0H600V217L484 154 418 97 401 105Z" fill="#bcd7d1" />
        <path d="M294 0 409 116 419 109 480 165 600 231" fill="none" stroke="#fffdf7" strokeWidth="6" />
        <text x="456" y="63" transform="rotate(35 456 63)" fill="#395e55" fontSize="14" letterSpacing="2">Río de la Plata</text>
        <path d="M355 30 468 147 446 155 331 52Z" fill="url(#park)" />
        <g className="districts">
          {counts.map(({ name, count }) => {
            const [d, x, y] = shapes[name];
            return <g key={name} onClick={() => select(active === name ? "" : name)} className="district"
              data-active={active === name} data-empty={!count}>
              <path d={d} className="surface" />
              <path d={d} fill="url(#streets)" opacity=".43" />
              <g transform={`translate(${x} ${y})`}>
                <circle r="17" cy="-13" />
                <text textAnchor="middle" y="-7" fontSize="17" fill="#fffef8">{count}</text>
                <text textAnchor="middle" y="27" className="map-label">{name}</text>
              </g>
            </g>;
          })}
        </g>
        <path d="m553 355 9-26 9 26-9-5Z" fill="#173d33" /><text x="562" y="322" textAnchor="middle" fontSize="13">N</text>
      </svg>
        <figcaption>Esquema sin escala. Cada número muestra cuántas propiedades verías al elegir ese barrio.</figcaption>
    </figure>
    <div className="map-side">
      <div className="area-copy" aria-live="polite">
        <p className="overline">{countText(list.length)} · Catálogo de demostración</p>
        <h2>{active || "Buenos Aires"}</h2>
        <p>{active ? barrios[active] : "Cada zona reúne las propiedades que coinciden con tu búsqueda. La selección de un barrio actualiza las fichas y los precios."}</p>
        {list.length > 0 && <strong>{prices(list)}</strong>}
      </div>
      <div className="zone-options" aria-label="Selección de barrio" role="group">
        {counts.map(({ name, count }) => <button key={name} aria-pressed={active === name} onClick={() => select(active === name ? "" : name)}>
          {name} <span>{count}</span>
        </button>)}
      </div>
      {active && <button className="action" onClick={() => select("")}><Icon name="left" />Todos los barrios</button>}
    </div>
  </div>;
}
