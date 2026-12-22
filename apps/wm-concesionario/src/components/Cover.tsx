import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { appUrl } from "@lib/urls";
import { img } from "@lib/media";
import {
  ars,
  condition,
  detailPath,
  km,
  nameOf,
  nuevos,
  spec,
  usados,
  type Auto,
} from "../content/inventory";
import Icon from "./Icon";
import { Actions } from "./Selection";
import "./cover.css";

const featured = [nuevos[2], nuevos[0], usados[1], usados[3]];
const captions: Record<string, string> = {
  m4: "Foto de referencia en plata · Unidad en azul",
  golf: "Foto de referencia del Golf R · Unidad Trendline",
  expedition: "Foto de referencia Max Limited · Unidad XLT",
};
function Scene({ car }: { car: Auto }) {
  return car.foto === "m4" ? (
    <div className="set" style={{ "--texture": `url(${img("satin")})` } as CSSProperties}>
      <div className="wall" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="asphalt" aria-hidden="true" />
      <div className="vehicle">
        <img className="mirror" aria-hidden="true" alt="" src={img("perfil")} />
        <img src={img("perfil")} alt={car.fotoAlt} width="1720" height="550" fetchPriority="high" />
      </div>
    </div>
  ) : (
    <div className={`road road-${car.foto}`}>
      <img src={img(car.foto)} alt={car.fotoAlt} fetchPriority="high" />
    </div>
  );
}
function Stats({ car }: { car: Auto }) {
  const data = [
    ["power", "Potencia", spec(car, "Potencia")],
    [
      "motor",
      car.combustible === "Eléctrico" ? "Autonomía" : "Motor",
      spec(car, "Motor") ?? spec(car, "Autonomía"),
    ],
    [
      "wheel",
      car.estado === "Usado" ? "Kilometraje" : "Tracción",
      car.estado === "Usado" ? km(car.km) : spec(car, "Tracción"),
    ],
  ] as const;
  return (
    <dl className="hero-data">
      {data.map(([icon, label, value]) => (
        <div key={label}>
          <dt>
            <Icon name={icon} size={26} />
            {label}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
let introSeen = false;
export default function Cover() {
  const [slide, move] = useState({ index: 0, last: -1, dir: 1 });
  const root = useRef<HTMLElement>(null);
  const down = useRef<number[]>([]);
  const car = featured[slide.index];
  function go(i: number, direction = 0) {
    move((s) => {
      const index = (direction ? s.index + direction + featured.length : i) % featured.length;
      return index === s.index ? s : { index, last: s.index, dir: direction || Math.sign(index - s.index) };
    });
  }
  useLayoutEffect(() => {
    const initial = slide.last === -1;
    if ((initial && introSeen) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    introSeen = true;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      if (!initial) tl.to(".leaving", { xPercent: -20 * slide.dir, opacity: 0, duration: 0.38 }, 0);
      tl.from(
        initial ? ".vehicle" : ".arriving",
        {
          xPercent: (initial ? -8 : 16) * slide.dir,
          opacity: initial ? 0.68 : 0,
          duration: initial ? 0.88 : 0.53,
          clearProps: "transform,opacity",
        },
        0,
      ).from(
        ".hero-copy > *, .hero-data div, .page-number",
        {
          opacity: 0.35,
          x: slide.dir * Math.min(23, innerWidth * 0.025),
          stagger: 0.028,
          duration: 0.42,
          clearProps: "transform,opacity",
        },
        0.025,
      );
      if (initial)
        tl.from(".wall i", { scaleY: 0.05, transformOrigin: "top", duration: 0.76, stagger: 0.06 }, 0);
    }, root);
    return () => ctx.revert();
  }, [slide]);
  return (
    <section
      ref={root}
      className="cover dark"
      aria-label="Vehículos destacados"
      aria-roledescription="carrusel"
      data-wm-hero
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          go(0, e.key === "ArrowRight" ? 1 : -1);
        }
      }}
      onTouchStart={(e) => {
        const p = e.touches[0];
        down.current = e.touches.length === 1 ? [p.clientX, p.clientY] : [];
      }}
      onTouchEnd={(e) => {
        const p = e.changedTouches[0],
          dx = p.clientX - down.current[0],
          dy = p.clientY - down.current[1];
        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.6) go(0, dx < 0 ? 1 : -1);
      }}
    >
      {slide.last >= 0 && (
        <div className="leaving" key={`out${slide.last}`} aria-hidden="true">
          <Scene car={featured[slide.last]} />
        </div>
      )}
      <div className="arriving" key={car.id}>
        <Scene car={car} />
      </div>
      <div className="wrap cover-inner">
        <div className="hero-copy" aria-live="polite" aria-atomic="true">
          <p className="eyebrow">
            Destacado <span>/</span> {condition(car)} · {car.anio}
          </p>
          <h1 className={car.modelo === "M4" ? "" : "long"}>{nameOf(car)}</h1>
          <p className="version">{car.version}</p>
          <div className="hero-price">
            {ars(car.precio)} <span>ARS</span>
          </div>
          <div className="row">
            <a className="btn primary" href={appUrl(detailPath(car))}>
              Ver la ficha <Icon name="up" />
            </a>
            <Actions auto={car} short />
          </div>
          <p className="hero-caption">{captions[car.foto] ?? "Fotografía de referencia del modelo"}</p>
        </div>
        <div className="hero-rail">
          <Stats car={car} />
          <div className="pager">
            <span className="page-number">0{slide.index + 1}</span>
            <div className="ticks">
              {featured.map((a, i) => (
                <button
                  key={a.id}
                  aria-label={`Mostrar ${nameOf(a)}`}
                  aria-pressed={slide.index === i}
                  onClick={() => go(i)}
                />
              ))}
            </div>
            <span>0{featured.length}</span>
            <button className="round" aria-label="Vehículo anterior" onClick={() => go(0, -1)}>
              <Icon name="prev" />
            </button>
            <button className="round" aria-label="Vehículo siguiente" onClick={() => go(0, 1)}>
              <Icon name="arrow" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
