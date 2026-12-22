import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { propiedades } from "../content/inmobiliaria";
import { countText, initial, queryFor, results, usd } from "../lib/catalog";
import { appUrl } from "../lib/urls";
import { Arrows, Facts, Photo, Save, useGesture } from "./Shared";
import Icon from "./Icon";
import SearchFields from "./SearchFields";

const selection = [
  propiedades.find(p => p.tipo === "PH")!,
  ...propiedades.filter(p => p.destacado),
];
const pad = (n: number) => String(n).padStart(2, "0");

function Windows() {
  const [index, setIndex] = useState(0);
  const p = selection[index];
  const move = (delta: number) => setIndex(i => (i + delta + selection.length) % selection.length);
  const gestures = useGesture(move);
  const frame = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const href = appUrl(`/propiedades/${p.id}`);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      if (!location.hash) gsap.from(frame.current!.querySelector(".stage"), {
        duration: .65, rotationY: -5, z: -50, x: 20, ease: "power3.out", clearProps: "transform",
      });
    });
    return () => mm.revert();
  }, []);

  useLayoutEffect(() => {
    if (refocus.current) {
      frame.current!.querySelector<HTMLElement>('[data-layer="0"] a')?.focus({ preventScroll: true });
      refocus.current = false;
    }
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const root = frame.current!;
      gsap.from(root.querySelectorAll(".caption h2, .caption .inline-data"), { x: 15, duration: .36, ease: "power3.out" });
      gsap.from(root.querySelector('[data-layer="0"] img'), { scale: 1.055, duration: .55, ease: "power2.out" });
    });
    return () => mm.revert();
  }, [index]);

  return <div ref={frame} role="region" aria-label="Selección de propiedades" aria-roledescription="carrusel"
    className="windows" {...gestures} onKeyDown={event => {
      if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && (event.target as Element).matches(".frame-hit")) {
        refocus.current = true;
      }
      gestures.onKeyDown(event);
    }}>
    <div className="stage">
      {selection.map((item, i) => {
        const layer = (i - index + selection.length) % selection.length;
        return <div className="plane" key={item.id} data-layer={layer} aria-hidden={layer > 2}>
          <Photo id={item.fotos[0]} eager={!layer} sizes={layer ? "440px" : "(max-width: 860px) 85vw, 49vw"} />
          {layer === 0 ? <a className="frame-hit" href={href} aria-label={`Ver ${item.title}`} />
            : layer < 3 && <button className="frame-hit" onClick={event => {
              refocus.current = event.detail === 0;
              setIndex(i);
            }} aria-label={`Mostrar ${item.title}`} />}
        </div>;
      })}
      <Save p={p} />
    </div>
    <div className="caption" aria-live="polite" aria-atomic="true">
      <div>
        <p className="overline">{p.zona} <span>·</span> {p.tipo}</p>
        <h2><a href={href}>{p.title} <Icon name="up" size={19} /></a></h2>
        <div className="inline-data"><strong className="price">{usd(p.precioUsd)}</strong><Facts p={p} /></div>
      </div>
    </div>
    <div className="reel">
      <div className="index-bar"><span>{pad(index + 1)}</span>
        {selection.map((item, i) => <button key={item.id} aria-label={`Seleccionar ${item.title}`} aria-pressed={i === index}
          onClick={() => setIndex(i)} />)}
        <span>{pad(selection.length)}</span>
      </div>
      <Arrows move={move} noun="Propiedad" />
    </div>
  </div>;
}

export default function Cover() {
  const [search, setSearch] = useState(initial);
  const count = results(search).length;
  return <section className="cover wrap" data-wm-hero>
    <div className="lead">
      <p className="overline rule">Inmobiliaria · CABA</p>
      <h1>Propiedades <br />en venta <span>en </span><em>Buenos Aires</em></h1>
      <p>Seis propiedades en cinco barrios. Cada ficha detalla el precio, la superficie y los aspectos a considerar antes de una visita.</p>
    </div>
    <Windows />
    <div className="home-search" role="search" aria-label="Buscar propiedades">
      <SearchFields search={search} change={patch => setSearch(s => ({ ...s, ...patch }))} />
      <div aria-live="polite">
        <a className="btn" href={appUrl(`/propiedades${queryFor(search)}`)}>
          <Icon name="search" />{count ? `Ver ${countText(count)}` : "Sin coincidencias · Ajustar filtros"}<Icon name="right" />
        </a>
      </div>
    </div>
  </section>;
}
