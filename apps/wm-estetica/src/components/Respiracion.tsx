import { useEffect, useRef, useState } from "react";

type State = "idle" | "running" | "paused" | "finished";
const lengths = [24, 48, 72];
const cycle = 8;

export default function Respiracion() {
  const root = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<State>("idle");
  const [duration, setDuration] = useState(lengths[0]);
  const [elapsed, setElapsed] = useState(0);
  const offset = useRef(0);
  const startTime = useRef(0);
  const phase = elapsed % cycle < cycle / 2 ? "Inhalación" : "Exhalación";
  const running = mode === "running";
  const active = running || mode === "paused";
  const [iteration, setIteration] = useState(0);

  function start(next: State) {
    offset.current = 0;
    startTime.current = performance.now();
    setElapsed(0);
    setMode(next);
    setIteration(n => n + 1);
  }
  function toggle() {
    if (!active) return start("running");
    if (running) {
      offset.current += performance.now() - startTime.current;
      setMode("paused");
    } else {
      startTime.current = performance.now();
      setMode("running");
    }
  }
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const time = (offset.current + performance.now() - startTime.current) / 1000;
      setElapsed(Math.min(duration, Math.floor(time)));
      if (time >= duration) setMode("finished");
    }, 125);
    return () => clearInterval(timer);
  }, [running, duration]);

  useEffect(() => {
    const pause = () => setMode(state => {
      if (state !== "running") return state;
      offset.current += performance.now() - startTime.current;
      return "paused";
    });
    const visibility = () => { if (document.hidden) pause(); };
    const observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause(); });
    observer.observe(root.current!);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("astro:before-swap", pause);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("astro:before-swap", pause);
    };
  }, []);
  return <section ref={root} id="respiracion" className="breath section" data-state={mode}>
    <div className="wrap breath-grid">
      <div className="breath-art" key={iteration}>
        <svg viewBox="0 0 400 400" aria-hidden="true" fill="none">
          <defs>
            <linearGradient id="edge" x1="0" x2=".9" y1="0" y2="1">
              <stop stopColor="#ffffe8"/><stop offset=".52" stopColor="#d7ffe2" stopOpacity=".23"/><stop offset="1" stopColor="#f4d0ac"/>
            </linearGradient>
          </defs>
          {Array.from({length: 24}, (_,i) => <ellipse key={i} cx="200" cy="200" rx={181-i*1.1} ry={110+i*.5}
            transform={`rotate(${i*7.5} 200 200)`} stroke="url(#edge)" strokeWidth={i%8 === 0 ? 2 : 1} fill="#c8f5ca" fillOpacity=".007" />)}
        </svg>
        <div>
          <span role="status">{running ? phase : mode === "paused" ? "En pausa" : mode === "finished" ? "Fin de la guía" : "A tu ritmo"}</span>
          <span className="label">{mode === "finished" ? 0 : duration - elapsed} s</span>
        </div>
      </div>
      <div>
        <p className="eyebrow">Guía visual opcional</p>
        <h2>Respiración<br /><em>en movimiento</em></h2>
        <p>La figura se expande durante cuatro segundos y se contrae durante otros cuatro. Puedes seguir tu propio ritmo, sin retener el aire ni forzar la respiración.</p>
        <p className="reduced-text">Con movimiento reducido, la guía indica cada fase con texto.</p>
        <fieldset disabled={active}>
          <legend className="label">Duración</legend>
          {lengths.map(n => <button key={n} aria-pressed={duration === n} onClick={() => { start("idle"); setDuration(n); }}>{n} s</button>)}
        </fieldset>
        <div className="actions">
          <button className="button" onClick={toggle}>{running ? "Pausar" : mode === "paused" ? "Continuar" : "Iniciar"}</button>
          <button className="text-link" onClick={() => start("idle")} disabled={mode === "idle"}>Reiniciar</button>
          <button className="text-link" onClick={() => start("finished")} disabled={!active}>Finalizar</button>
        </div>
        <p className="fine">Si sientes incomodidad, puedes detener la guía en cualquier momento. Esta actividad no tiene fines terapéuticos.</p>
      </div>
    </div>
  </section>;
}
