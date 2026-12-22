import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { countText, fieldKeys, fields, initial, parseSearch, queryFor, results, sorts, views, type Search } from "../lib/catalog";
import { useSelection } from "../lib/selection";
import { appPath, appUrl } from "../lib/urls";
import Icon from "./Icon";
import PropertyCard from "./PropertyCard";
import SearchFields from "./SearchFields";
import { Modal } from "./Shared";
import UrbanMap from "./UrbanMap";

if (typeof window !== "undefined") gsap.registerPlugin(Flip);
const cards = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>("[data-property]"));

function useReflow(signature: string) {
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const animation = useRef<gsap.core.Timeline | null>(null);
  const ghosts = useRef<HTMLElement[]>([]);
  function stop() {
    animation.current?.progress(1).kill();
    animation.current = null;
    ghosts.current.forEach(el => el.remove());
    ghosts.current = [];
    previous.current = null;
  }
  function capture(next: string[]) {
    stop();
    if (!root.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const keep = [];
    for (const element of cards(root.current)) {
      if (next.includes(element.dataset.property!)) {
        keep.push(element);
        continue;
      }
      // Only a decorative snapshot leaves; no live controls or detached cards are animated.
      const img = element.querySelector("img");
      if (!img) continue;
      const { top, left, width, height, bottom } = img.getBoundingClientRect();
      if (top > innerHeight || bottom < 0) continue;
      const ghost = document.createElement("img");
      ghost.src = img.currentSrc;
      ghost.alt = "";
      ghost.className = "departing";
      Object.assign(ghost.style, { top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px` });
      document.body.append(ghost);
      ghosts.current.push(ghost);
    }
    previous.current = Flip.getState(keep);
  }
  useLayoutEffect(() => {
    const state = previous.current;
    if (!state || !root.current) return;
    previous.current = null;
    const targets = cards(root.current);
    const tl = gsap.timeline({ onComplete: () => {
      ghosts.current.forEach(el => el.remove());
      ghosts.current = [];
    } });
    animation.current = tl;
    if (ghosts.current.length) tl.to(ghosts.current, { opacity: 0, scale: .97, duration: .14 }, 0);
    if (targets.length) tl.add(Flip.from(state, {
      targets, duration: .32, ease: "power2.out", scale: true, prune: true, simple: true,
      onEnter: els => gsap.fromTo(els, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .23, clearProps: "opacity,transform" }),
    }), 0);
  }, [signature]);
  useEffect(() => {
    document.addEventListener("astro:before-swap", stop);
    return () => { stop(); document.removeEventListener("astro:before-swap", stop); };
  }, []);
  return { root, capture };
}

export default function PropertyFinder() {
  const [s, setSearch] = useState(initial);
  const [panel, setPanel] = useState(false);
  const { saved } = useSelection();
  const visible = results(s, saved);
  const selected = fieldKeys.filter(key => s[key]);
  const query = queryFor(s);
  const { root, capture } = useReflow(`${query}/${visible.map(p => p.id).join()}`);
  const map = useRef<HTMLDivElement>(null);
  const returning = useRef<string | undefined>(undefined);
  const count = `${countText(visible.length)} ${visible.length === 1 ? "coincide" : "coinciden"}`;

  useLayoutEffect(() => {
    function read() {
      // Astro can dispatch popstate for a destination hash before this island unmounts.
      if (appPath(location.pathname) !== "/propiedades") return;
      const next = parseSearch(location.search);
      returning.current = history.state?.claveReturn;
      setSearch(next);
      history.replaceState(history.state, "", location.pathname + queryFor(next) + location.hash);
    }
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  useEffect(() => {
    const key = returning.current || location.hash.slice(1);
    if (!key.startsWith("prop-") || !visible.some(p => `prop-${p.id}` === key)) return;
    const frame = requestAnimationFrame(() => {
      const item = document.getElementById(key);
      if (!item) return;
      const rect = item.getBoundingClientRect();
      if (rect.top < 0 || rect.top > innerHeight * .65) item.scrollIntoView({ block: "center", behavior: "instant" });
      item.querySelector<HTMLElement>("h3 a")?.focus({ preventScroll: true });
      returning.current = undefined;
    });
    return () => cancelAnimationFrame(frame);
  }, [s, saved]);

  function change(patch: Partial<Search>) {
    const next = { ...s, ...patch };
    if (queryFor(next) === query) return;
    if (next.vista === s.vista || (next.vista !== "mapa" && s.vista !== "mapa")) {
      capture(results(next, saved).map(p => p.id));
    }
    history.replaceState({ ...history.state, claveReturn: undefined }, "", location.pathname + queryFor(next));
    setSearch(next);
  }
  const clear = () => change({ ...initial, vista: s.vista, orden: s.orden, favoritos: s.favoritos });
  const reset = <button className="action clear" onClick={clear} disabled={!selected.length}>Limpiar filtros</button>;
  const filters = <SearchFields search={s} change={change} />;
  const selectZone = (zona: string) => change({ vista: "mapa", zona });
  const emptySaved = s.favoritos && !saved.length;
  return <>
    <header className="finder-heading">
      <h1>{s.favoritos ? "Favoritos" : "Propiedades en venta"}</h1>
      <button className="action save" aria-pressed={s.favoritos} onClick={() => change({ favoritos: !s.favoritos })}>
        <Icon name="heart" />{s.favoritos ? "Ver todo el catálogo" : "Solo favoritos"}
      </button>
    </header>
    <aside className="filter-bar" aria-label="Filtros de búsqueda">{filters}{reset}</aside>
    <button className="mobile-filters btn" onClick={() => setPanel(true)} aria-haspopup="dialog">
      <Icon name="filters" /> Filtros{selected.length > 0 && ` (${selected.length})`} <span>{countText(visible.length)}</span>
    </button>
    {panel && <Modal title="Filtros" kind="filter-modal" close={() => setPanel(false)}>
      {filters}{reset}<button className="btn" onClick={() => setPanel(false)}>Ver {countText(visible.length)}<Icon name="right" /></button>
    </Modal>}
    {selected.length > 0 && <div className="chips">
      <span>{selected.length} {selected.length === 1 ? "filtro activo" : "filtros activos"}</span>
      {selected.map(key => {
        const label = fields[key].items.find(item => item.value === s[key])!.label;
        return <button key={key} aria-label={`Quitar filtro: ${label}`} onClick={() => change({ [key]: "" })}>{label}<Icon name="close" size={14} /></button>;
      })}
    </div>}
    <div className="toolbar">
      <p role="status" aria-atomic="true">{count}</p>
      <label className="order">Ordenar
        <select value={s.orden} onChange={e => change({ orden: e.target.value as Search["orden"] })}>
          {Object.entries(sorts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <div className="view-switch" role="group" aria-label="Vista de resultados">
        {(Object.keys(views) as Search["vista"][]).map(key => <button key={key} aria-label={views[key]} title={views[key]}
          aria-pressed={s.vista === key} onClick={() => change({ vista: key })}><Icon name={key} size={18} /></button>)}
      </div>
    </div>
    {s.vista === "mapa" && <div ref={map}><UrbanMap selected={s.zona} select={selectZone} list={visible}
      candidates={results({ ...s, zona: "" }, saved)} /></div>}
    <div ref={root} className={`collection ${s.vista === "galeria" ? "" : "rows"}`}>
      {visible.map((p, index) => <PropertyCard p={p} key={p.id} query={query} eager={index === 0}
        expanded={s.vista === "galeria" && visible.length === 1}
        onOpen={() => history.replaceState({ ...history.state, claveReturn: `prop-${p.id}` }, "")}
        onZone={() => {
          selectZone(p.zona);
          requestAnimationFrame(() => map.current?.scrollIntoView({ block: "center" }));
        }} />)}
    </div>
    {!visible.length && <div className="empty">
      <Icon name={emptySaved ? "heart" : "search"} size={36} />
      <h2>{emptySaved ? "Todavía no hay favoritos" : "Sin resultados para estos filtros"}</h2>
      <p>{emptySaved ? "El corazón de cada ficha guarda la propiedad en este navegador." : "Puedes quitar un criterio de la lista o limpiar los filtros para ampliar la búsqueda."}</p>
      {emptySaved ? <a className="btn" href={appUrl("/propiedades")}>Ver todas las propiedades</a> : <button className="btn" onClick={clear}>Restablecer búsqueda</button>}
    </div>}
  </>;
}
