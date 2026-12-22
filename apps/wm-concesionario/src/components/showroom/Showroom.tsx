import { useEffect, useRef, useState } from "react";
import { appUrl } from "@lib/urls";
import type { studio, View } from "./studio";

const views: View[] = ["Tres cuartos", "Frontal", "Lateral", "Trasera", "Llantas"];
const stills: Record<View, string> = {
  "Tres cuartos": "concepto",
  Frontal: "concepto-frontal",
  Lateral: "concepto-lateral",
  Trasera: "concepto-trasera",
  Llantas: "concepto-llantas",
};
const paints = [
  ["Amarillo competición", "#f4b705"],
  ["Plata", "#a9b3c2"],
  ["Blanco perlado", "#f2f0e9"],
  ["Azul profundo", "#154eb2"],
  ["Rojo deportivo", "#c71d16"],
  ["Grafito", "#303441"],
];
const notes: Record<string, string> = {
  Ópticas:
    "El conjunto delantero concentra la luz sobre el camino. La firma luminosa permite reconocer la silueta del vehículo a distancia.",
  Llantas:
    "Los radios unen el centro de la rueda con el aro que sostiene el neumático. Entre ellos se distinguen el disco y la pinza de freno.",
  Cristales:
    "La inclinación del parabrisas y los pilares laterales define la transición entre el capó y el techo. También condiciona el campo de visión.",
  Pintura:
    "La capa de color y el barniz responden de forma distinta a la luz. Los reflejos continuos permiten seguir el relieve de los guardabarros.",
};
const controls: Record<string, [number, number, number]> = {
  ArrowLeft: [-0.16, 0, 0],
  ArrowRight: [0.16, 0, 0],
  ArrowUp: [0, 0.06, 0],
  ArrowDown: [0, -0.06, 0],
  "+": [0, 0, -0.07],
  "=": [0, 0, -0.07],
  "-": [0, 0, 0.07],
};

export default function Showroom() {
  const host = useRef<HTMLDivElement>(null),
    api = useRef<ReturnType<typeof studio> | null>(null);
  const [status, setStatus] = useState<"idle" | "ready" | "fallback">("idle");
  const [attempt, retry] = useState(0);
  const [paint, choose] = useState(0),
    [part, show] = useState(""),
    [view, setView] = useState<View | null>("Tres cuartos");
  function change(v: View, detail = "") {
    show(detail);
    setView(v);
    api.current?.preset(v);
  }
  function select(name: string) {
    change(name === "Llantas" ? "Llantas" : name === "Cristales" ? "Lateral" : "Tres cuartos", name);
  }
  useEffect(() => {
    const el = host.current!,
      canvas = el.querySelector("canvas")!;
    let cancelled = false;
    function stop() {
      cancelled = true;
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restore);
      api.current?.dispose();
      api.current = null;
    }
    function lost(e: Event) {
      e.preventDefault();
      setView("Tres cuartos");
      show("");
      setStatus("fallback");
    }
    function restore() {
      if (cancelled) return;
      setView("Tres cuartos");
      show("");
      setStatus("idle");
      retry((n) => n + 1);
    }
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting || cancelled) return;
      observer.disconnect();
      try {
        const { studio } = await import("./studio");
        if (cancelled) return;
        api.current = studio(
          canvas,
          Array.from(el.querySelectorAll("[data-part]")),
          select,
          () => setView(null),
          () => setStatus("fallback"),
        );
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("fallback");
      }
    });
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restore);
    document.addEventListener("astro:before-swap", stop, { once: true });
    observer.observe(el);
    return () => {
      document.removeEventListener("astro:before-swap", stop);
      stop();
    };
  }, [attempt]);
  useEffect(() => {
    api.current?.finish(paints[paint][1]);
  }, [paint, status]);
  useEffect(() => {
    api.current?.highlight(part);
  }, [part, status]);
  const ready = status === "ready";
  const angle = view ?? "Tres cuartos";
  return (
    <section id="showroom" className="studio dark">
      <div className="wrap">
        <div className="studio-heading">
          <div>
            <p className="eyebrow">Estudio de diseño</p>
            <h2>Showroom 3D</h2>
          </div>
          <p>
            Cupé conceptual de AUTOPISTA. La carrocería y sus acabados son ilustrativos e independientes del
            catálogo.
          </p>
        </div>
        <div className="stage" ref={host}>
          {!ready && (
            <img
              className="illustration"
              src={appUrl(`/garage/${stills[angle]}.webp`)}
              alt={`Cupé conceptual de dos puertas. Vista: ${angle.toLowerCase()}.`}
              loading="lazy"
            />
          )}
          <canvas
            key={attempt}
            style={{ opacity: ready ? 1 : 0 }}
            tabIndex={ready ? 0 : -1}
            aria-hidden={!ready}
            aria-label="Cupé conceptual. Flechas para girar e inclinar, más y menos para acercar y alejar, Inicio para restablecer."
            onKeyDown={(e) => {
              if (e.key === "Home") {
                e.preventDefault();
                change("Tres cuartos");
              } else if (controls[e.key]) {
                e.preventDefault();
                api.current?.adjust(...controls[e.key]);
              }
            }}
          />
          {Object.keys(notes).map((name) => (
            <button
              key={name}
              data-part={name}
              hidden={!ready}
              aria-label={`Detalle: ${name}`}
              onClick={() => select(name)}
              aria-pressed={name === part}
            >
              +
            </button>
          ))}
          {ready && (
            <div className="lens">
              <button aria-label="Acercar" onClick={() => api.current?.adjust(0, 0, -0.07)}>
                +
              </button>
              <button aria-label="Alejar" onClick={() => api.current?.adjust(0, 0, 0.07)}>
                −
              </button>
              <button aria-label="Restablecer cámara" onClick={() => change("Tres cuartos")}>
                ↺
              </button>
            </div>
          )}
        </div>
        <div className="console">
          <div>
            <span className="micro" role="status">
              {ready
                ? "Cámara · arrastrar para girar"
                : status === "idle"
                  ? "Vista previa de la cupé"
                  : "Ilustraciones de la cupé · vistas fijas"}
            </span>
            {status !== "idle" && (
              <div className="choices">
                {views.map((v) => (
                  <button
                    key={v}
                    aria-pressed={view === v}
                    onClick={() => change(v, v === "Llantas" ? v : "")}
                  >
                    {v}
                  </button>
                ))}
              </div>
            )}
          </div>
          {ready ? (
            <div>
              <span className="micro" aria-live="polite">
                Acabado · {paints[paint][0]}
              </span>
              <div className="swatches">
                {paints.map(([name, hex], i) => (
                  <button
                    key={name}
                    aria-label={name}
                    title={name}
                    aria-pressed={i === paint}
                    onClick={() => choose(i)}
                  >
                    <span style={{ backgroundColor: hex }} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            status === "fallback" && (
              <button
                className="text-link"
                onClick={() => {
                  setStatus("idle");
                  show("");
                  setView("Tres cuartos");
                  retry((n) => n + 1);
                }}
              >
                Reintentar vista 3D
              </button>
            )
          )}
        </div>
        <div className="studio-info">
          <div className="choices">
            {Object.keys(notes).map((name, i) => (
              <button key={name} onClick={() => select(name)} aria-pressed={part === name}>
                <small>0{i + 1}</small> {name}
              </button>
            ))}
          </div>
          <p aria-live="polite">
            {part
              ? notes[part]
              : ready
                ? "Selecciona un punto de la carrocería o un componente de la lista para ver su función."
                : "La lista de componentes permite consultar cada detalle en las ilustraciones."}
          </p>
          {part ? (
            <button className="text-link" onClick={() => change("Tres cuartos")}>
              Vista general ↺
            </button>
          ) : (
            <a className="text-link" href={appUrl("/nuevos")}>
              Ver modelos 0 km ↗
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
