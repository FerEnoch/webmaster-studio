import { useRef, useState, type PointerEvent } from "react";
import { comparison } from "../content/estetica";
import { photo } from "../lib/media";
import Arrow from "./Arrow";

const start = 42;
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export default function AntesDespues() {
  const [value, setValue] = useState(start);
  const control = useRef<HTMLButtonElement>(null);
  const pointer = useRef<number | null>(null);
  function move(e: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setValue(clamp((e.clientX - rect.left) * 100 / rect.width));
  }
  return <div className="wrap compare-grid">
    <div className="compare-copy">
      <p className="eyebrow">Estudio de luz</p>
      <h2>Antes y después<br /><em>del color</em></h2>
      <p id="comparison-note">{comparison}</p>
      <p className="fine">El separador se mueve con el dedo, el mouse o las flechas del teclado.</p>
      <div className="compare-controls">
        <button aria-label="Ver solo tono cálido" onClick={() => setValue(0)}><Arrow /></button>
        <span>{value} %</span>
        <button aria-label="Ver solo tono frío" onClick={() => setValue(100)}><Arrow /></button>
        <button onClick={() => setValue(start)}>Restablecer</button>
      </div>
    </div>
    <div className="wm-ad__frame" onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      pointer.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      control.current?.focus({ preventScroll: true });
      move(e);
    }} onPointerMove={move} onLostPointerCapture={() => { pointer.current = null; }}>
      <img {...photo("retrato")} className="wm-ad__img" loading="lazy" />
      <img {...photo("retrato")} alt="" className="wm-ad__img cool" loading="lazy" style={{ clipPath: `inset(0 ${100-value}% 0 0)` }} />
      <div className="compare-labels"><span>Antes · Frío</span><span>Después · Cálido</span></div>
      <span className="compare-disclaimer">Simulación de color · Una misma fotografía</span>
      <div className="divider" style={{ left: `${value}%` }}></div>
      <button ref={control} className="wm-ad__btn" role="slider" aria-label="Proporción de tono frío"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-valuetext={`${value} % frío, ${100-value} % cálido`}
        aria-describedby="comparison-note" style={{ left: `clamp(25px, ${value}%, 100% - 25px)` }}
        onKeyDown={e => {
          const delta = e.shiftKey ? 10 : 1;
          const steps: Record<string, number> = { ArrowLeft: -delta, ArrowRight: delta, ArrowUp: delta, ArrowDown: -delta, PageDown: -10, PageUp: 10, Home: -100, End: 100 };
          if (!Object.hasOwn(steps, e.key)) return;
          e.preventDefault();
          setValue(clamp(value + steps[e.key]));
        }}>
        <svg aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 32 20" width="28"><path d="M11 3 4 10l7 7m10-14 7 7-7 7"/></svg>
      </button>
    </div>
  </div>;
}
