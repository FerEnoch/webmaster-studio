import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { defaultCatalogQuery, OPERATIONS, parseCatalogQuery, PROPERTY_TYPES, serializeCatalogQuery, SORTS, type CatalogQuery, type Sort } from "../lib/catalog";
import { properties, type Property } from "../lib/properties";
import { ARS_PER_USD } from "../lib/experiences";
import { useFavorites } from "../lib/favorites";
import MapView from "./MapView";
import PropertyCard from "./PropertyCard";
import Comparison from "./Comparison";
import Icon from "./Icon";

const views = { grid: "Lista", index: "Índice", map: "Mapa" } as const;
const normalize = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const usd = (p: Property) => p.currency === "USD" ? p.price : p.price / ARS_PER_USD;

export default function Catalog({ initialQuery }: { initialQuery: CatalogQuery }) {
  const [query, setQuery] = useState(initialQuery);
  const [hover, setHover] = useState<string | null>(null);
  const [compare, setCompare] = useState<Property[]>([]);
  const favorites = useFavorites();
  const results = useRef<HTMLDivElement>(null);
  const typing = useRef(false);
  const before = useRef<ReturnType<typeof Flip.getState> | null>(null);

  useEffect(() => {
    gsap.registerPlugin(Flip);
    const sync = () => {
      typing.current = false;
      setQuery(parseCatalogQuery(new URLSearchParams(location.search)));
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useLayoutEffect(() => {
    if (!before.current) return;
    const animation = Flip.from(before.current, { duration: .32, ease: "power2.out", scale: true });
    before.current = null;
    return () => { animation.progress(1).kill(); };
  }, [query]);

  const update = (patch: Partial<CatalogQuery>) => {
    if (patch.sort && results.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const cards = results.current.querySelectorAll(".property-card");
      if (cards.length > 1) before.current = Flip.getState(cards);
    }
    const next = { ...query, ...patch };
    setQuery(next);
    const url = `${location.pathname}${serializeCatalogQuery(next)}`;
    if (url === location.pathname + location.search) return;
    if (patch.q !== undefined && typing.current && Object.keys(patch).length === 1) history.replaceState(history.state,"",url);
    else history.pushState(null,"",url);
    typing.current = patch.q !== undefined && Object.keys(patch).length === 1;
  };
  const list = useMemo(() => {
    const text = normalize(query.q);
    const result = properties.filter((p) =>
      (query.op === "Todas" || p.op === query.op) &&
      (query.type === "Todos" || p.type === query.type) &&
      (!query.amb || (p.amb ?? 0) >= query.amb) &&
      (!query.favs || favorites.includes(p.slug)) &&
      (!text || normalize(`${p.title} ${p.barrio} ${p.ciudad}`).includes(text)));
    if (query.sort === "precio-asc") result.sort((a,b) => usd(a) - usd(b));
    if (query.sort === "precio-desc") result.sort((a,b) => usd(b) - usd(a));
    if (query.sort === "m2") result.sort((a,b) => b.m2 - a.m2);
    return result;
  }, [query, favorites]);
  const count = `${list.length} ${list.length === 1 ? "propiedad" : "propiedades"}`;
  const active = serializeCatalogQuery({ ...query, favs: false, view: "grid" });
  const mode = query.view;

  return <div className="wrap catalog">
    <div className="split">
      <div><p className="eyebrow">{query.favs ? "Colección personal" : "Catálogo residencial"}</p>
        <h1 aria-live="polite">{count}{query.favs && (list.length === 1 ? " guardada" : " guardadas")}</h1>
      </div>
      <label className="search"><Icon name="search" /><input value={query.q} maxLength={80} onChange={(e) => update({q:e.target.value})} onBlur={() => { typing.current = false; }}
        aria-label="Buscar barrio o ciudad" placeholder="Nombre, barrio o ciudad" /></label>
    </div>
    {query.favs && <div className="saved-intro">
      <p>Los favoritos se guardan solo en este navegador. Es posible comparar hasta tres propiedades.</p>
      <button className="text-link" onClick={() => update({favs:false})}>Ver todas <Icon name="arrow" /></button>
    </div>}
    <div className="filters">
      <Chips options={OPERATIONS} value={query.op} onChange={(op) => update({op})} label="Operación" />
      <Chips options={PROPERTY_TYPES} value={query.type} onChange={(type) => update({type})} label="Tipo" />
      <select aria-label="Ambientes" value={query.amb} onChange={e => update({amb:Number(e.target.value)})}>
        <option value={0}>Ambientes</option>
        {[1,2,3,4].map(n => <option key={n} value={n}>{n}+ amb.</option>)}
      </select>
      <select aria-label="Ordenar" value={query.sort} onChange={e => update({sort:e.target.value as Sort})}>
        {Object.entries(SORTS).map(([key,title]) => <option key={key} value={key}>{title}</option>)}
      </select>
    </div>
    <div className="catalog-options">
      <div className="toggle" role="group" aria-label="Vista del catálogo">
        {(Object.keys(views) as (keyof typeof views)[]).map(view => <button key={view} aria-pressed={mode === view} onClick={() => update({view})}>{views[view]}</button>)}
      </div>
      {active && <button className="reset" onClick={() => update({...defaultCatalogQuery,favs:query.favs,view:mode})}>Restablecer filtros <Icon name="close" /></button>}
    </div>
    {query.sort.startsWith("precio") && <p className="sort-note">Orden por importe publicado con una equivalencia ficticia de 1 USD = {ARS_PER_USD.toLocaleString("es-AR")} ARS. Los alquileres son mensuales.</p>}
    <div className={`results view-${mode}`}>
      <div data-catalog-list ref={results}>
        {list.map(p => {
          const selected = compare.includes(p);
          return <PropertyCard key={p.slug} property={p} highlighted={hover === p.slug} saved={query.favs} onHover={setHover}>
            <button aria-pressed={selected} aria-label={`Comparar ${p.title}`} disabled={!selected && compare.length >= 3}
              onClick={() => setCompare(selected ? compare.filter(item => item !== p) : [...compare,p])}>
              <Icon name={selected ? "check" : "compare"} />{selected ? "En comparación" : "Comparar"}
            </button>
          </PropertyCard>;
        })}
        {!list.length && <div className="empty">
          <h2>Sin resultados</h2>
          <p>{query.favs && !favorites.length ? "El corazón de cada ficha permite guardar una propiedad aquí." : "Ninguna propiedad coincide con todos los filtros."}</p>
          <button className="button" onClick={() => update(defaultCatalogQuery)}>Ver el catálogo completo <Icon name="arrow" /></button>
        </div>}
      </div>
      {mode === "map" && <MapView items={list} active={hover} onHover={setHover} />}
    </div>
    {compare.length > 0 && <Comparison items={compare} clear={() => setCompare([])} />}
  </div>;
}

function Chips<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: string; onChange: (value: T) => void; label: string }) {
  return <div className="toggle" role="group" aria-label={label}>
    {options.map(item => <button key={item} aria-pressed={value === item} onClick={() => onChange(item)}>{item}</button>)}
  </div>;
}
