import { useRef, useState } from "react";
import { img } from "@lib/media";
import Icon from "./Icon";

// Posiciones de recorte sobre cada original, expresadas como porcentaje.
const details: Record<string, [string, number, number][]> = {
  "500": [
    ["Rueda delantera", 8, 82],
    ["Puerta", 54, 60],
    ["Rueda trasera", 90, 82],
  ],
  golf: [
    ["Frente", 21, 64],
    ["Parabrisas", 34, 36],
    ["Lateral", 62, 59],
  ],
  tucson: [
    ["Lateral", 12, 55],
    ["Rueda", 48, 96],
    ["Parrilla", 94, 71],
  ],
  expedition: [
    ["Parrilla", 0, 66],
    ["Parabrisas", 11, 48],
    ["Lateral", 37, 73],
  ],
  "model-3": [
    ["Lateral", 43, 75],
    ["Parabrisas", 70, 51],
    ["Frente", 92, 87],
  ],
  "model-y": [
    ["Perfil trasero", 12, 44],
    ["Cristales", 55, 22],
    ["Frente", 100, 58],
  ],
  m4: [
    ["Rueda trasera", 16, 78],
    ["Puerta", 51, 61],
    ["Rueda delantera", 87, 78],
  ],
};
export default function Viewer({ photo, alt }: { photo: string; alt: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [scale, zoom] = useState(1);
  const [focus, pan] = useState([50, 50]);
  const down = useRef<number[]>([]);
  function reset() {
    zoom(1);
    pan([50, 50]);
  }
  function bound(n: number) {
    return Math.min(100, Math.max(0, n));
  }
  function setZoom(value: number) {
    if (value <= 1) reset();
    else zoom(Math.min(3, value));
  }
  return (
    <div className="viewer">
      <button className="open-image" aria-label="Ampliar fotografía" onClick={() => ref.current?.showModal()}>
        <img src={img(photo)} alt={alt} width={1800} height={1200} fetchPriority="high" />
        <span>
          <Icon name="zoom" /> Ampliar
        </span>
      </button>
      <dialog
        className="loupe dark"
        ref={ref}
        aria-label="Visor de fotografía"
        onClose={reset}
        onKeyDown={(e) => {
          const arrows: Record<string, number[]> = {
            ArrowLeft: [-12, 0],
            ArrowRight: [12, 0],
            ArrowUp: [0, -12],
            ArrowDown: [0, 12],
          };
          const step = arrows[e.key];
          if (step) {
            e.preventDefault();
            pan(([x, y]) => [bound(x + step[0]), bound(y + step[1])]);
          }
          if (e.key === "+" || e.key === "-") setZoom(scale + (e.key === "+" ? 0.5 : -0.5));
        }}
      >
        <div className="split">
          <span className="micro">Fotografía de referencia</span>
          <button className="btn" onClick={() => ref.current?.close()}>
            Cerrar <Icon name="close" />
          </button>
        </div>
        <div className="lens-window">
          <div
            onPointerDown={(e) => {
              if (scale === 1) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              down.current = [e.clientX, e.clientY, ...focus];
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId) || scale <= 1) return;
              const [x, y, fx, fy] = down.current,
                el = e.currentTarget;
              pan([
                bound(fx - ((e.clientX - x) * 100) / (el.clientWidth * (scale - 1))),
                bound(fy - ((e.clientY - y) * 100) / (el.clientHeight * (scale - 1))),
              ]);
            }}
          >
            <img
              src={img(photo)}
              alt={alt}
              draggable={false}
              style={{ transform: `scale(${scale})`, transformOrigin: `${focus[0]}% ${focus[1]}%` }}
            />
          </div>
        </div>
        <div className="split photo-controls">
          <div className="choices">
            {details[photo].map(([region, x, y]) => (
              <button
                key={region}
                aria-pressed={scale > 1 && focus[0] === x && focus[1] === y}
                onClick={() => {
                  pan([x, y]);
                  zoom(2.5);
                }}
              >
                {region}
              </button>
            ))}
          </div>
          <div className="row">
            <button
              className="square"
              aria-label="Reducir"
              disabled={scale === 1}
              onClick={() => setZoom(scale - 0.5)}
            >
              −
            </button>
            <output>{scale * 100}%</output>
            <button
              className="square"
              aria-label="Ampliar detalle"
              disabled={scale === 3}
              onClick={() => setZoom(scale + 0.5)}
            >
              +
            </button>
            <button className="text-link" onClick={reset}>
              Original
            </button>
          </div>
        </div>
        <p className="fine">
          Detalles de la misma fotografía. Al ampliar, puedes arrastrar la imagen o usar las flechas.
        </p>
      </dialog>
    </div>
  );
}
