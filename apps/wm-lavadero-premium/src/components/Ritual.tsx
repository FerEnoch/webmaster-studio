import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { markIslandCommitted } from '../lib/hydration';
import { ritualBeats, ritualChapters } from '../lib/home';
import Studio, { type StudioHandle, type StudioStatus } from './Studio';
import { useRitualScroll } from './FondoScroll';
import '../styles/ritual.css';

interface Props {
  title: string[];
  subtitle?: string;
  servicesUrl: string;
  live?: ReactNode;
}

export default function Ritual({ title, subtitle, servicesUrl, live }: Props) {
  const scene = useRef<HTMLDivElement>(null);
  const studio = useRef<StudioHandle>(null);
  const [status, setStatus] = useState<StudioStatus>('loading');
  const [paused, setPaused] = useState(false);
  const [light, setLight] = useState(0.42);
  const [split, setSplit] = useState(0.5);
  useLayoutEffect(() => markIslandCommitted(scene.current), []);
  useRitualScroll(scene, studio);
  const ready = status === 'ready';

  return (
    <div ref={scene} className="gg-cinema" data-gg-hydration-root data-renderer={status}>
      <div className="gg-cinema-cyclorama" aria-hidden="true" />
      <div className="gg-cover-frame" aria-hidden="true" />
      <section data-wm-hero className="gg-cover wm-container" aria-labelledby="portada">
        <div className="gg-cover-lead">
          <p className="gg-kicker">Lavado y cuidado de pintura</p>
          <h1 className="gg-display" id="portada"><span>{title[0]}</span>{' '}<em className="gg-secondary">{title[1]}</em></h1>
        </div>
        <div className="gg-cover-actions">
          <p>{subtitle}</p>
          <a className="gg-btn" href={servicesUrl}>Armá tu tratamiento</a>
          <div className="gg-cover-live">{live}</div>
        </div>
        <div className="gg-cover-links">
          <a href="#tour"><span aria-hidden="true">↓</span> Recorré el ritual</a>
          <a href="#inspeccion">Estudio de pintura <span aria-hidden="true">↘</span></a>
          <span className="gg-label gg-cover-index">Estudio de luz <span aria-hidden="true">/</span> 01</span>
          <button className="gg-cover-pause" type="button" disabled={!ready} onClick={() => setPaused((value) => !value)}>
            {paused ? 'Reanudar giro' : 'Pausar giro'}
          </button>
        </div>
      </section>

      <section className="gg-ritual wm-container" id="tour" aria-labelledby="tour-title" tabIndex={-1}>
        <header className="gg-ritual-header">
          <p className="gg-kicker">El ritual de cuidado</p>
          <h2 className="gg-display" id="tour-title">Etapas del detailing</h2>
          <nav className="gg-ritual-nav" aria-label="Escenas del recorrido">
            {ritualBeats.map((beat) => <a href={`#${beat.id}`} key={beat.id}>{beat.title}</a>)}
          </nav>
        </header>
        <div className="gg-ritual-chapters">
          {ritualChapters.map((chapter, index) => (
            <section className="gg-ritual-chapter" aria-labelledby={`capitulo-${index + 1}`} key={chapter.label}>
              <h3 className="gg-label" id={`capitulo-${index + 1}`}><span aria-hidden="true">0{index + 1} / </span><span>{chapter.label}</span></h3>
              {chapter.beats.map((beat) => (
                <article id={beat.id} data-ritual-beat={beat.id} className="gg-ritual-beat" tabIndex={-1} key={beat.id}>
                  <div className="gg-ritual-copy">
                    <h4 className="gg-display gg-secondary">{beat.title}</h4>
                    <p>{beat.detail}</p>
                    {beat.id === 'resultado' && <a className="gg-text-link gg-home-text-action" href={servicesUrl}>Ver tratamientos <span aria-hidden="true">↗</span></a>}
                  </div>
                  {beat.id === ritualBeats[0].id && <div className="gg-ritual-slot" aria-hidden="true" />}
                </article>
              ))}
            </section>
          ))}
        </div>
      </section>

      <section className="gg-inspector wm-container" id="inspeccion" aria-labelledby="inspeccion-titulo" tabIndex={-1}>
        <div className="gg-inspector-lead">
          <p className="gg-kicker">Estudio de pintura</p>
          <h2 className="gg-display" id="inspeccion-titulo">El reflejo <em className="gg-secondary">en la pintura</em></h2>
          <p>El tratamiento atenúa las marcas finas y define el reflejo.</p>
          <p className="gg-inspector-disclaimer">Visualización ilustrativa de los acabados.</p>
        </div>
        <div className="gg-inspector-frame">
          <div className="gg-paint-split" style={{ '--split': `${split * 100}%` } as CSSProperties}>
            <span aria-hidden="true">Antes</span><span aria-hidden="true">Después</span>
            <input type="range" min="0" max="100" step="1" value={Math.round(split * 100)} disabled={!ready}
              aria-label="Comparación de acabados" aria-valuetext={`Antes: ${Math.round(split * 100)} %. Después: ${100 - Math.round(split * 100)} %.`}
              onChange={(event) => setSplit(event.currentTarget.valueAsNumber / 100)} />
          </div>
          {status !== 'ready' && <p className="gg-inspector-status" role="status">{status === 'fallback'
            ? 'La comparación en vivo requiere una vista 3D disponible.' : 'Vista 3D en preparación…'}</p>}
        </div>
        <label className="gg-inspector-light">Posición de la luz
          <input type="range" min="0" max="100" step="1" value={Math.round(light * 100)} disabled={!ready}
            onChange={(event) => setLight(event.currentTarget.valueAsNumber / 100)} />
        </label>
      </section>

      <div className="gg-cinema-dock">
        <Studio ref={studio} light={light} split={split} paused={paused}
          onStatusChange={setStatus} showInspectionControls={false} />
      </div>
    </div>
  );
}