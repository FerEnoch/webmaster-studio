import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { ars, findCars, km, type Auto } from "../content/inventory";
import Car from "./Car";
import Icon from "./Icon";

type Filters = {
  query: string;
  marca: string;
  modelo: string;
  price: number;
  distance: number;
  order: string;
};
// Survives swaps in the same Astro document. No search or price in the URL.
const cache = new Map<string, Filters>();
const sorts: Record<string, (a: Auto, b: Auto) => number> = {
  "precio-asc": (a, b) => a.precio - b.precio,
  "precio-desc": (a, b) => b.precio - a.precio,
  "km-asc": (a, b) => a.km - b.km,
  "anio-desc": (a, b) => b.anio - a.anio,
};
export default function StockFilters({ autos }: { autos: Auto[] }) {
  const kind = autos[0].estado,
    used = kind === "Usado";
  const all: Filters = {
    query: "",
    marca: "Todas",
    modelo: "Todos",
    price: Math.max(...autos.map((a) => a.precio)),
    distance: Math.max(...autos.map((a) => a.km)),
    order: "precio-asc",
  };
  const [filters, set] = useState(all);
  const [expanded, expand] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const before = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const transition = useRef<gsap.core.Timeline | null>(null);
  const { query, marca, modelo, price, distance, order } = filters;
  const marks = [...new Set(autos.map((a) => a.marca))].sort();
  const brands = autos.filter((a) => marca === "Todas" || a.marca === marca);
  const models = [...new Set(brands.map((a) => a.modelo))].sort();
  const cars = findCars(brands, query)
    .filter((a) => (modelo === "Todos" || a.modelo === modelo) && a.precio <= price && a.km <= distance)
    .sort(sorts[order]);
  const criteria = [
    query.trim(),
    marca !== all.marca && marca,
    modelo !== all.modelo && modelo,
    price !== all.price && `Hasta ${ars(price)}`,
    distance !== all.distance && `Hasta ${km(distance)}`,
  ].filter(Boolean);
  useEffect(() => {
    gsap.registerPlugin(Flip);
    const previous = cache.get(kind);
    if (previous) {
      set(previous);
      expand(true);
    }
    return () => {
      transition.current?.kill();
    };
  }, [kind]);
  function change(update: Partial<Filters>) {
    const next = { ...filters, ...update };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      transition.current?.progress(1);
      before.current = Flip.getState(grid.current!.querySelectorAll(".unit"));
    }
    cache.set(kind, next);
    set(next);
  }
  useLayoutEffect(() => {
    if (!before.current) return;
    const targets = grid.current!.querySelectorAll(".unit");
    transition.current = Flip.from(before.current, {
      targets,
      duration: 0.29,
      ease: "power2.out",
      scale: true,
      onEnter: (els) =>
        gsap.fromTo(
          els,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.21, clearProps: "opacity,transform" },
        ),
    });
    before.current = null;
  }, [filters]);
  return (
    <div className="stock-layout">
      <aside className="stock-controls" aria-label="Filtros de vehículos">
        <div className="search-row">
          <label className="field">
            <span>Buscar en {used ? "usados" : "0 km"}</span>
            <span className="search">
              <Icon name="search" size={18} />
              <input
                type="search"
                placeholder="Marca, modelo o versión"
                value={query}
                onChange={(e) => change({ query: e.target.value })}
              />
            </span>
          </label>
          <button
            className="btn filter-button"
            aria-expanded={expanded}
            aria-controls="more-filters"
            onClick={() => expand(!expanded)}
          >
            Filtros {expanded ? "−" : "+"}
          </button>
        </div>
        <div id="more-filters" className={expanded ? "expanded" : ""}>
          <label className="field">
            Marca
            <select value={marca} onChange={(e) => change({ marca: e.target.value, modelo: "Todos" })}>
              <option value="Todas">Todas las marcas</option>
              {marks.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Modelo
            <select value={modelo} onChange={(e) => change({ modelo: e.target.value })}>
              <option value="Todos">Todos los modelos</option>
              {models.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="split">
              Precio máximo <b>{ars(price)}</b>
            </span>
            <input
              type="range"
              min={Math.min(...autos.map((a) => a.precio))}
              max={all.price}
              step="100000"
              value={price}
              aria-valuetext={ars(price)}
              onChange={(e) => change({ price: e.target.valueAsNumber })}
            />
          </label>
          {used && (
            <label className="field">
              <span className="split">
                Kilometraje máximo <b>{km(distance)}</b>
              </span>
              <input
                type="range"
                min={0}
                max={all.distance}
                step="100"
                value={distance}
                aria-valuetext={km(distance)}
                onChange={(e) => change({ distance: e.target.valueAsNumber })}
              />
            </label>
          )}
        </div>
        <button className="text-link" onClick={() => change(all)}>
          Restablecer filtros
        </button>
      </aside>
      <div>
        <div className="split stock-count">
          <div role="status">
            <strong>{cars.length === 1 ? "1 unidad coincide" : `${cars.length} unidades coinciden`}</strong>
            {criteria.length > 0 && <p className="fine">{criteria.join(" · ")}</p>}
          </div>
          <label className="field">
            Ordenar por
            <select value={order} onChange={(e) => change({ order: e.target.value })}>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
              {used && (
                <>
                  <option value="km-asc">Menos kilómetros</option>
                  <option value="anio-desc">Más nuevo primero</option>
                </>
              )}
            </select>
          </label>
        </div>
        <div className={`grid-units results ${cars.length === 1 ? "single" : ""}`} ref={grid}>
          {cars.map((a) => (
            <Car auto={a} key={a.id} />
          ))}
        </div>
        {!cars.length && (
          <div className="empty">
            <h3>Sin coincidencias</h3>
            <p>Prueba con otro modelo o amplía los límites de búsqueda.</p>
            <button className="btn primary" onClick={() => change(all)}>
              Ver todas las unidades
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
