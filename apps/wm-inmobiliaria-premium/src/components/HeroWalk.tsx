import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { area, chapter, featured, formatPrice, presentation } from "../lib/properties";
import { heroSizes, imagePath, imageSrcSet, propertyHref } from "../lib/paths";
import { appUrl } from "../lib/urls";
import { usePhotograph, useSwipe } from "../lib/motion";
import Icon from "./Icon";

export default function HeroWalk() {
  const section = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const total = featured.length;
  const current = featured[step];
  const { image, alt } = presentation(current);
  const next = presentation(featured[(step + 1) % total]);
  const photo = usePhotograph(image, next.image, "72% 48%");
  const href = propertyHref(current.slug);
  const isLot = current.type === "Terreno";

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    const root = section.current!;
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const back = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)?.type === "back_forward";
      if (!back) gsap.from(root.querySelectorAll(".hero-copy > *"), {
        y: 18, opacity: .7, duration: .68, stagger: .055, ease: "power3.out", clearProps: "transform,opacity",
      });
      gsap.from("[data-featured-track] .property-media", {
        y: 28, clipPath: "inset(6% 0 0 0)", stagger: .07, duration: .75, clearProps: "all",
        scrollTrigger: { trigger: "[data-featured-track]", start: "top 96%", once: true },
      });
    });
    mm.add("(min-width: 900px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)", () => {
      let last = 0;
      ScrollTrigger.create({
        trigger: root, start: "top top", end: "bottom bottom",
        onUpdate(self) {
          const index = Math.round(self.progress * (total - 1));
          if (index !== last) { setStep(index); last = index; }
        },
      });
      const lens = root.querySelector<HTMLElement>(".hero-lens")!;
      const pan = gsap.quickTo(lens, "x", { duration: .95, ease: "power2.out" });
      const move = (event: PointerEvent) => {
        if (event.pointerType === "mouse") pan((event.clientX / innerWidth - .5) * 14);
      };
      root.addEventListener("pointermove", move);
      return () => root.removeEventListener("pointermove", move);
    });
    return () => mm.revert();
  }, [total]);

  function select(index: number) {
    const selected = (index + total) % total;
    setStep(selected);
    const el = section.current!;
    const distance = el.offsetHeight - el.firstElementChild!.clientHeight;
    if (distance > 1) window.scrollTo(0, el.offsetTop + (el.offsetHeight-innerHeight) * selected / (total - 1));
  }
  const swipe = useSwipe((delta) => select(step + delta));
  return (
    <section data-hero ref={section} className="hero-walk" aria-label="Selección de propiedades" {...swipe}
      onKeyDown={(e) => {
        if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); select(step + (e.key === "ArrowLeft" ? -1 : 1)); }
      }}>
      <div className="hero-stage">
        <div className="hero-lens" style={{viewTransitionName: `photo-${current.slug}`}}>
          <img key={image} ref={photo} src={imagePath(image,1600)} srcSet={imageSrcSet(image)} sizes={heroSizes}
            alt={alt} fetchPriority="high" decoding="async" data-local-image />
        </div>
        <div className="wrap hero-layout">
          <div data-hero-step className="hero-copy" aria-live="polite" aria-atomic="true">
            <p className="location"><Icon name="pin" />{current.barrio} · {current.ciudad}</p>
            <h1 key={current.slug} className={current.title.length > 15 ? "long-name" : ""}>{current.title}</h1>
            <div className="hero-specs">
              <span><Icon name={isLot ? "lot" : "plan"} />{area(current.m2)} {isLot ? "de terreno" : "construidos"}</span>
              {current.m2Lote && !isLot && <span><Icon name="lot" />{area(current.m2Lote)} de terreno</span>}
              {current.dorm && <span><Icon name="bed" />{current.dorm} dormitorios</span>}
            </div>
            <div className="hero-value"><strong>{formatPrice(current)}</strong><span>{current.op}</span></div>
            <div className="hero-ctas">
              <a className="button light" href={href}>Ver propiedad <Icon name="upRight" /></a>
              <a className="tour-link" href={`${href}#${isLot ? "terreno" : "experiencia"}`}>
                <Icon name={isLot ? "lot" : "play"} />{isLot ? "Ver maqueta" : "Ver recorrido"}
              </a>
            </div>
          </div>
          <nav className="hero-rail" aria-label="Propiedades destacadas">
            <div className="hero-arrows">
              <button className="circle prev" aria-label="Propiedad anterior" onClick={() => select(step - 1)}><Icon name="arrow" /></button>
              <button className="circle" aria-label="Propiedad siguiente" onClick={() => select(step + 1)}><Icon name="arrow" /></button>
              <span className="hero-meter">{chapter(step + 1)}<span><i style={{ transform: `scaleX(${(step+1)/total})` }} /></span>{chapter(total)}</span>
            </div>
            <div className="hero-frames">
              {featured.map((item, i) => <button data-hero-frame={i+1} key={item.slug} aria-label={`${chapter(i+1)} — ${item.title}`} title={item.title}
                aria-current={step === i ? "step" : undefined} onClick={() => select(i)}>
                <img src={imagePath(presentation(item).image,480)} width="96" height="60" alt="" decoding="async" fetchPriority="low" />
              </button>)}
            </div>
            <a href={appUrl("/propiedades")} className="all-link" aria-label="Ver todas las propiedades">Ver todas <Icon name="upRight" /></a>
          </nav>
        </div>
      </div>
    </section>
  );
}

export function HomeSearch() {
  const [operation, setOperation] = useState("Venta");
  const [type, setType] = useState("Todas");
  return <div className="home-search">
    <div className="toggle" role="group" aria-label="Operación">
      {["Venta","Alquiler"].map((op) => <button key={op} aria-pressed={op === operation} onClick={() => setOperation(op)}>{op}</button>)}
    </div>
    <select aria-label="Tipo de propiedad" value={type} onChange={(e) => setType(e.target.value)}>
      <option value="Todas">Todos los tipos</option>
      {["Casa","Departamento","Loft","Terreno"].map((item) => <option key={item}>{item}</option>)}
    </select>
    <a className="button" href={appUrl(`/propiedades?op=${operation}${type === "Todas" ? "" : `&type=${type}`}`)}><Icon name="search" />Buscar</a>
  </div>;
}
