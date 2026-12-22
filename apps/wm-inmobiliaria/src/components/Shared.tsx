import { useEffect, useRef, type ReactNode, type TouchEvent } from "react";
import type { Propiedad } from "../content/inmobiliaria";
import { description, photo, type PhotoId } from "../lib/media";
import { compare, save, useSelection } from "../lib/selection";
import Icon from "./Icon";

export function Photo({ id, eager, sizes = "(max-width: 680px) 92vw, 34vw", decorative }: {
  id: PhotoId; eager?: boolean; sizes?: string; decorative?: boolean;
}) {
  return <img src={photo(id)} srcSet={`${photo(id, 480)} 480w, ${photo(id)} 1200w`} sizes={sizes}
    alt={decorative ? "" : description(id)} width="1200" height="840" decoding="async"
    loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} />;
}

export function Save({ p, text = false }: { p: Propiedad; text?: boolean }) {
  const active = useSelection().saved.includes(p.id);
  return <button className={text ? "save action" : "save circle"} aria-pressed={active}
    aria-label={`${active ? "Quitar de favoritos" : "Guardar"}: ${p.title}`} onClick={() => save(p.id)}>
    <Icon name="heart" />{text && (active ? "Guardada" : "Guardar")}
  </button>;
}
export function Compare({ p }: { p: Propiedad }) {
  const active = useSelection().compare.includes(p.id);
  return <button className="action compare" aria-pressed={active} onClick={() => compare(p.id)}
    aria-label={`${active ? "Quitar del comparador" : "Comparar"}: ${p.title}`}>
    <Icon name={active ? "check" : "compare"} size={18} />{active ? "En comparación" : "Comparar"}
  </button>;
}
export function Facts({ p }: { p: Propiedad }) {
  return <div className="facts"><span><Icon name="area" size={17} />{p.m2} m²</span>
    <span><Icon name="ambientes" size={17} />{p.ambientes} ambientes</span></div>;
}
export function Notes({ p }: { p: Propiedad }) {
  return <ol className="notes">{p.imperfecciones.map(note => <li key={note}>{note}</li>)}</ol>;
}
export function Arrows({ move, noun }: { move: (delta: number) => void; noun: string }) {
  return <div className="arrows">{[-1, 1].map(n => <button className="circle" key={n} onClick={() => move(n)}
    aria-label={`${noun} ${n < 0 ? "anterior" : "siguiente"}`}><Icon name={n < 0 ? "left" : "right"} /></button>)}</div>;
}
export function useGesture(move: (delta: number) => void) {
  const start = useRef<{x: number; y: number} | null>(null);
  return {
    onTouchStart(e: TouchEvent) {
      const t = e.touches[0];
      start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd(e: TouchEvent) {
      const a = start.current;
      start.current = null;
      if (!a) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - a.x;
      if (Math.abs(dx) > Math.max(40, Math.abs(t.clientY - a.y) * 1.4)) move(dx < 0 ? 1 : -1);
    },
    onKeyDown(e: React.KeyboardEvent) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    },
  };
}

export function Modal({ title, close, children, kind, onKeyDown }: {
  title: string; close: () => void; children: ReactNode; kind: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLDialogElement>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    const trigger = document.activeElement as HTMLElement | null;
    el.showModal();
    const dismiss = () => el.close();
    document.addEventListener("astro:before-swap", dismiss);
    return () => {
      document.removeEventListener("astro:before-swap", dismiss);
      el.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={dialog} aria-label={title} className={kind} onCancel={close} onKeyDown={onKeyDown}
    onClick={e => { if (e.target === dialog.current) close(); }}>
    <div className="modal-body">
      <div className="modal-top"><h2>{title}</h2><button className="circle" onClick={close} aria-label="Cerrar"><Icon name="close" /></button></div>
      {children}
    </div>
  </dialog>;
}
