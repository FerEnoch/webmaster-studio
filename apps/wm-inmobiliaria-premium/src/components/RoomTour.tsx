import { useEffect, useId, useRef, useState } from "react";
import { imagePath, imageSrcSet } from "../lib/paths";
import { usePhotograph, useReducedMotion, useSwipe } from "../lib/motion";
import { chapter } from "../lib/properties";
import type { TourRoom } from "../lib/experiences";
import Icon from "./Icon";
import "./RoomTour.css";

type Props = { rooms: TourRoom[]; propertyTitle: string; preview?: boolean };

// Coordinates in the uncropped original, independent of the viewport.
const details: Record<string, [number,number,string]> = {
  "hero-arrival":[.53,.48,"Fachada de vidrio"],
  "laguna-living":[.77,.43,"Ventanal de piso a techo"],
  "laguna-kitchen":[.69,.44,"Muebles de madera"],
  "laguna-pool":[.49,.75,"Pileta exterior"],
  "hero-villa-pool":[.44,.53,"Iluminación interior"],
};

function Station({ room, next, expanded, fullSize }: { room: TourRoom; next: TourRoom; expanded: boolean; fullSize: boolean }) {
  const vertical = room.imagen === "laguna-kitchen";
  const contain = vertical || expanded;
  const mark = useRef<HTMLButtonElement>(null);
  const detail = details[room.imagen];
  const [tip, setTip] = useState("");
  const origin = room.id === "galeria" || room.id === "living" ? "75% 48%" : vertical ? "28% 55%" : "50% 48%";
  const image = usePhotograph(room.imagen, next.imagen, origin, fullSize);
  useEffect(() => {
    const img = image.current;
    const point = mark.current;
    if (!img || !detail || !point) return;
    function position() {
      const { naturalWidth:w, naturalHeight:h, clientWidth:width, clientHeight:height } = img!;
      if (!w || !h) return;
      const scale = (contain ? Math.min : Math.max)(width/w,height/h);
      const x = width/2 + (detail[0]-.5)*w*scale;
      const y = height/2 + (detail[1]-.5)*h*scale;
      point!.hidden = x < 30 || x > width-30 || y < 50 || y > height-80;
      point!.style.left = `${x}px`;
      point!.style.top = `${y}px`;
      point!.style.setProperty("--offset", `${Math.max(100-x,Math.min(0,width-x-100))}px`);
    }
    const observer = new ResizeObserver(position);
    observer.observe(img);
    img.addEventListener("load",position);
    position();
    return () => { img.removeEventListener("load",position); observer.disconnect(); };
  }, [detail, contain, image, room.imagen]);

  return <>
    <div className="tour-image" data-portrait={vertical || undefined}>
      <img key={room.imagen} ref={image} src={imagePath(room.imagen,480)} srcSet={fullSize ? imageSrcSet(room.imagen) : undefined}
        sizes={vertical ? "(max-width:640px) 100vw, 620px" : "(max-width:640px) 850px, 100vw"} alt={room.alt} decoding="async"
        draggable={false} loading={expanded ? "eager" : "lazy"} data-local-image data-tour-photo={room.id}
        style={{objectFit: contain ? "contain" : "cover"}} />
    </div>
    {detail && <button key={room.id} className="photo-point" ref={mark} aria-label={detail[2]} aria-expanded={tip === room.id}
      onClick={() => setTip(tip === room.id ? "" : room.id)}>
      <span aria-hidden="true">{tip === room.id ? "−" : "+"}</span>
      {tip === room.id && <b>{detail[2]}</b>}
    </button>}
  </>;
}

export default function RoomTour({ rooms, propertyTitle, preview = false }: Props) {
  const [fullSize, setFullSize] = useState(!preview);
  useEffect(() => { if (preview) setFullSize(true); }, [preview]);
  const [index, setIndex] = useState(0);
  const [guided, setGuided] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const reduced = useReducedMotion();
  const hint = useId();
  const rail = useRef<HTMLOListElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const count = rooms.length;
  const room = rooms[index];
  const last = index === count - 1;
  const previous = (index + count - 1) % count;
  const next = (index + 1) % count;
  function choose(i: number) { setGuided(false); setIndex(i); }
  const swipe = useSwipe(delta => choose(delta < 0 ? previous : next));
  useEffect(() => {
    if (!guided) return;
    if (reduced || last) { setGuided(false); return; }
    const timer = window.setTimeout(() => setIndex(index+1),4200);
    const pause = () => { if (document.hidden) setGuided(false); };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && !expanded) setGuided(false); });
    observer?.observe(root.current!);
    document.addEventListener("visibilitychange", pause);
    return () => { clearTimeout(timer); observer?.disconnect(); document.removeEventListener("visibilitychange",pause); };
  }, [guided, reduced, index, last, expanded]);
  useEffect(() => {
    const track = rail.current;
    const target = track?.children[index] as HTMLElement;
    if (!track || !target) return;
    const bounds = track.getBoundingClientRect();
    const card = target.getBoundingClientRect();
    if (card.left < bounds.left) track.scrollLeft -= Math.ceil(bounds.left - card.left);
    else if (card.right > bounds.right) track.scrollLeft += Math.ceil(card.right - bounds.right);
  }, [index, expanded]);

  const content = <>
    <div data-tour-viewport className="room-tour__viewer" role="group" aria-label={`Fotos del recorrido de ${propertyTitle}`}
      aria-describedby={hint} tabIndex={0} {...swipe}>
      <Station room={room} next={rooms[next]} expanded={expanded} fullSize={fullSize} />
      <div className="room-top">
        <span>{chapter(index+1)} <i>/</i> {chapter(count)}</span>
        {expanded ? <button onClick={() => modal.current?.close()}><Icon name="close" />Cerrar recorrido</button>
          : <button ref={opener} onClick={() => { setExpanded(true); modal.current?.showModal(); }}><Icon name="expand" />Ampliar recorrido</button>}
      </div>
      <div className="room-bottom">
        <div>
          <h3 data-tour-counter aria-live="polite">{room.nombre}<span className="sr-only"> · {index+1} de {count}</span></h3>
          <p>{room.descripcion}</p>
        </div>
        <div className="duo">
          <button className="circle prev" aria-label={`Anterior: ${rooms[previous].nombre}`} onClick={() => choose(previous)}><Icon name="arrow" /></button>
          <button className="tour-next" aria-label={last ? `Volver a ${rooms[next].nombre}` : `Siguiente: ${rooms[next].nombre}`} onClick={() => choose(next)}>
            <span><small>{last ? "Volver a" : "Siguiente"}</small>{rooms[next].nombre}</span><Icon name="arrow" />
          </button>
        </div>
      </div>
    </div>
    <ol ref={rail} className="room-rail" role="list" aria-label="Paradas del recorrido">
      {rooms.map((item,i) => <li key={item.id}>
        <button className="room-tour__stop" data-tour-room={item.id} aria-current={i === index ? "step" : undefined} onClick={() => choose(i)}>
          <img src={imagePath(item.imagen,480)} width="96" height="66" alt="" loading="lazy" decoding="async" />
          <span><small aria-hidden="true">{chapter(i+1)}</small>{item.nombre}</span>
        </button>
      </li>)}
    </ol>
    <div className="tour-foot">
      <p id={hint}>Fotografías ilustrativas de distintos espacios. Navegación con las flechas del teclado o por deslizamiento.</p>
      <button className="tour-link" disabled={reduced} aria-pressed={guided} onClick={() => { if (!guided && last) setIndex(0); setGuided(!guided); }}>
        {guided ? <span aria-hidden="true">Ⅱ</span> : <Icon name="play" />} Modo guiado
      </button>
      {reduced && <span>Guía automática desactivada por movimiento reducido.</span>}
    </div>
  </>;
  return <div data-room-tour className="room-tour" ref={root} onKeyDown={e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); choose(e.key === "ArrowRight" ? next : previous); }
  }}>
    {!expanded && content}
    <dialog ref={modal} className="tour-modal dark" aria-label={`Recorrido ampliado de ${propertyTitle}`} onClose={() => {
      setExpanded(false);
      requestAnimationFrame(() => opener.current?.focus({preventScroll:true}));
    }}>{expanded && content}</dialog>
  </div>;
}
