import { useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties, type PointerEvent, type Ref } from 'react';
import still from '../assets/studio/gt-still.webp?url';
import { ANCHORS, VIEW_LABELS, type CameraView, type HotspotId, type Paint, type Treatment } from '../lib/studio/direction';
import { clamp } from '../lib/studio/surfaces';
import type { StudioOptions, StudioSession, StudioStatus } from '../lib/studio/renderer';
import '../styles/studio.css';

export { PAINTS, VIEW_LABELS } from '../lib/studio/direction';
export type { CameraView, HotspotId, Paint, Treatment } from '../lib/studio/direction';
export type { StudioStatus } from '../lib/studio/renderer';

export interface StudioHotspot {
  label: string;
  /** Already formatted by the commercial caller; this view never computes prices. */
  price?: string;
  selected?: boolean;
  disabled?: boolean;
  describedBy?: string;
}
export interface StudioHandle {
  /** Home narrative: camera stops at 0/.25/.5/.75/1 after the turntable handoff. */
  setScene: (progress: number, handoff: number, inspection: boolean, paintBlend?: number, frameFront?: boolean) => void;
  setView: (view: CameraView) => void;
  reset: () => void;
}
export interface StudioProps {
  ref?: Ref<StudioHandle>;
  kind?: 'home' | 'configurator';
  /** Host styling; override --gg-studio-height or set an explicit block-size. */
  className?: string;
  style?: CSSProperties;
  /** A route owns one Studio; change these inputs instead of mounting a second canvas. */
  progress?: number;
  view?: CameraView;
  intro?: boolean;
  paint?: Paint;
  treatment?: Treatment;
  inspection?: boolean;
  light?: number;
  treated?: boolean;
  split?: number;
  paused?: boolean;
  showInspectionControls?: boolean;
  onLightChange?: (light: number) => void;
  onTreatedChange?: (treated: boolean) => void;
  hotspots?: Partial<Record<HotspotId, StudioHotspot>>;
  onHotspotToggle?: (id: HotspotId) => void;
  onStatusChange?: (status: StudioStatus) => void;
}

const INTRO_KEY = 'gg-studio-introduced';
const DEFAULT_VIEW: CameraView = 'general';
const HOTSPOT_IDS = Object.keys(ANCHORS) as HotspotId[];
const VIEW_IDS = Object.keys(VIEW_LABELS) as CameraView[];
let introducedInDocument = false;

function canIntroduce() {
  if (introducedInDocument) return false;
  try { return sessionStorage.getItem(INTRO_KEY) !== 'true'; } catch { return true; }
}
function introduced() {
  introducedInDocument = true;
  try { sessionStorage.setItem(INTRO_KEY, 'true'); } catch { /* Storage is optional. */ }
}

/** Original GT cyclorama. Astro: hydrate once per route; do not mount alongside FondoScroll. */
export default function Studio({
  ref, kind = 'home', className, style, progress, view, intro = true, paint = 'titanio', treatment = 'completo',
  inspection = false, light, treated, split, paused, showInspectionControls = true, onLightChange, onTreatedChange,
  hotspots, onHotspotToggle, onStatusChange,
}: StudioProps) {
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const imageSpace = useRef<HTMLDivElement>(null);
  const engine = useRef<StudioSession | null>(null);
  const progressInput = useRef(progress ?? 0);
  const selectedView = useRef<CameraView>(view ?? DEFAULT_VIEW);
  const statusCallback = useRef(onStatusChange);
  const hotspotsEls = useRef<Partial<Record<HotspotId, HTMLButtonElement>>>({});
  const projections = useRef<Partial<Record<HotspotId, { x: number; y: number } | null>>>({});
  const drag = useRef<{ id: number; x: number; y: number; engaged: boolean } | null>(null);
  const [status, setStatus] = useState<StudioStatus>('loading');
  const [preset, setPreset] = useState<CameraView>(view ?? DEFAULT_VIEW);
  const [hotspotFeedback, setHotspotFeedback] = useState<HotspotId | null>(null);
  const [lamp, setLamp] = useState(0.35);
  const [coating, setCoating] = useState(false);
  const currentLight = light ?? lamp;
  const currentTreatment = treated ?? coating;
  const input = useRef<StudioOptions>({ kind, progress: progress ?? 0, view: view ?? DEFAULT_VIEW, intro, paint, treatment,
    inspection, light: currentLight, treated: currentTreatment, split, paused });

  function choose(next: CameraView) {
    const same = selectedView.current === next;
    selectedView.current = next;
    input.current = { ...input.current, view: next };
    engine.current?.options(input.current);
    if (same) engine.current?.reset();
    setPreset(next);
    setHotspotFeedback(null);
  }

  function reset() { choose(DEFAULT_VIEW); }

  useImperativeHandle(ref, () => ({
    setScene(next, handoff, inspection, paintBlend, frameFront) {
      progressInput.current = clamp(next);
      input.current = { ...input.current, progress: progressInput.current, handoff, inspection, paintBlend, frameFront };
      engine.current?.options(input.current);
    },
    setView: choose, reset,
  }), []);

  useEffect(() => { statusCallback.current = onStatusChange; }, [onStatusChange]);
  useEffect(() => {
    if (view === undefined) return;
    choose(view);
  }, [view]);
  useEffect(() => {
    if (progress !== undefined) progressInput.current = clamp(Number.isFinite(progress) ? progress : 0);
    input.current = { ...input.current, kind, intro, paint, treatment, split, paused,
      inspection: split === undefined ? inspection : input.current.inspection,
      light: currentLight, treated: currentTreatment, progress: progressInput.current, view: selectedView.current };
    engine.current?.options(input.current);
  }, [kind, intro, paint, treatment, inspection, currentLight, currentTreatment, progress, split, paused]);

  useEffect(() => {
    const target = imageSpace.current;
    if (!target) return;
    let alive = true, visible = false, swapping = false, attempted = false;
    let canvas: HTMLCanvasElement | undefined;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const removeCanvas = () => {
      canvas?.remove();
      canvas = undefined;
    };
    const updateStatus = (next: StudioStatus) => {
      if (!alive) return;
      setStatus(next);
      statusCallback.current?.(next);
    };
    const active = () => alive && target.isConnected && visible && !document.hidden && !swapping;
    const synchronize = () => {
      engine.current?.activity(active());
      if (!active() || attempted) return;
      attempted = true;
      void import('../lib/studio/renderer').then(({ startStudio }) => {
        if (!alive || !target.isConnected) return;
        if (!active()) { attempted = false; return; }
        canvas = document.createElement('canvas');
        canvas.className = 'gg-studio-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        target.append(canvas);
        const bounds = target.getBoundingClientRect();
        engine.current = startStudio(canvas, input.current, {
          status: updateStatus, canIntroduce, introduced,
          project(anchor, position) {
            projections.current[anchor] = position;
            putHotspot(hotspotsEls.current[anchor], position);
          },
        }, media.matches, bounds.width, bounds.height);
      }).catch(() => {
        if (!alive) return;
        removeCanvas();
        updateStatus('fallback');
      });
    };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      synchronize();
    });
    intersection.observe(target);
    const size = () => {
      const bounds = target.getBoundingClientRect();
      engine.current?.size(bounds.width, bounds.height);
    };
    const resize = new ResizeObserver(size);
    resize.observe(target);
    const beforeSwap = () => { swapping = true; synchronize(); };
    const afterSwap = () => {
      if (!target.isConnected) dispose();
      else { swapping = false; size(); synchronize(); }
    };
    const motion = () => engine.current?.motion(media.matches);
    document.addEventListener('visibilitychange', synchronize);
    document.addEventListener('astro:before-swap', beforeSwap);
    document.addEventListener('astro:after-swap', afterSwap);
    document.addEventListener('astro:page-load', afterSwap);
    media.addEventListener('change', motion);
    window.addEventListener('resize', size, { passive: true });

    function dispose() {
      if (!alive) return;
      alive = false;
      intersection.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', synchronize);
      document.removeEventListener('astro:before-swap', beforeSwap);
      document.removeEventListener('astro:after-swap', afterSwap);
      document.removeEventListener('astro:page-load', afterSwap);
      media.removeEventListener('change', motion);
      window.removeEventListener('resize', size);
      const session = engine.current;
      engine.current = null;
      removeCanvas();
      session?.dispose();
    }
    return dispose;
  }, []);

  function applyLight(value: number) {
    const next = clamp(value);
    input.current = { ...input.current, light: next };
    engine.current?.options(input.current);
    setLamp(next);
    onLightChange?.(next);
  }

  function moveLight(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    applyLight((event.clientX - bounds.left) / bounds.width);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (status !== 'ready' || (!inspection && kind !== 'configurator') || event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    setHotspotFeedback(null);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, engaged: false };
    if (inspection && event.pointerType === 'mouse') moveLight(event);
  }

  function updateDrag(event: PointerEvent<HTMLDivElement>) {
    if (status === 'fallback' && event.pointerType === 'mouse') {
      const bounds = event.currentTarget.getBoundingClientRect();
      host.current?.style.setProperty('--studio-fallback-y', `${clamp((event.clientX - bounds.left) / bounds.width) * 7 - 3.5}deg`);
    }
    if (status !== 'ready' || (event.target as HTMLElement).closest('button')) return;
    const gesture = drag.current;
    if (!gesture && inspection && event.pointerType === 'mouse') moveLight(event);
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.engaged && Math.abs(dx) < Math.max(6, Math.abs(dy) * 1.2)) return;
    if (!gesture.engaged) {
      gesture.engaged = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (inspection) moveLight(event);
    else engine.current?.orbit(-dx * 0.007);
    gesture.x = event.clientX;
    gesture.y = event.clientY;
  }

  function stopDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  const ready = status === 'ready';
  return (
    <div ref={host} className={['gg-studio', className].filter(Boolean).join(' ')} style={style}
      data-studio={kind} data-status={status} data-inspection={inspection || undefined}>
      <div ref={imageSpace} className="gg-studio-image" role="group" aria-label={inspection ? 'Inspección de pintura' : 'Estudio de luz, gran turismo'}
        aria-describedby={kind === 'configurator' ? `${id}-hint` : undefined}
        onPointerDown={startDrag} onPointerMove={updateDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag}
        onLostPointerCapture={stopDrag} onPointerLeave={() => {
          if (!drag.current?.engaged) drag.current = null;
          host.current?.style.removeProperty('--studio-fallback-y');
        }}>
        <img className="gg-studio-still" src={still} width={1440} height={810} draggable={false} decoding="async"
          loading={kind === 'home' ? 'eager' : 'lazy'} fetchPriority={kind === 'home' ? 'high' : undefined}
          alt={ready ? '' : 'Gran turismo de referencia, de frente y de costado bajo una luz fría de estudio.'} />
        {ready && kind === 'configurator' && !inspection && onHotspotToggle && HOTSPOT_IDS.map((anchor) => {
          const spot = hotspots?.[anchor];
          if (!spot) return null;
          return <button type="button" className="gg-studio-hotspot" key={anchor}
            ref={(element) => {
              if (!element) { delete hotspotsEls.current[anchor]; return; }
              hotspotsEls.current[anchor] = element;
              putHotspot(element, projections.current[anchor] ?? null);
            }}
            aria-label={[spot.label, spot.price].filter(Boolean).join(' · ')} aria-pressed={!!spot.selected}
            aria-describedby={spot.describedBy} disabled={spot.disabled} data-feedback={hotspotFeedback === anchor || undefined}
            onFocus={() => setHotspotFeedback(anchor)} onClick={() => {
              setHotspotFeedback(anchor);
              onHotspotToggle(anchor);
            }}>
            <span aria-hidden="true">{spot.selected ? '✓' : '+'}</span>
            <span className="gg-studio-hotspot-label" aria-hidden="true">{spot.label}{spot.price && <small>{spot.price}</small>}</span>
          </button>;
        })}
      </div>
      {kind === 'configurator' && <>
        <div className="gg-studio-controls" hidden={!ready || inspection}>
          <div className="gg-studio-presets" role="group" aria-label="Vistas del vehículo">
            {VIEW_IDS.map((item) => <button type="button" key={item} aria-pressed={preset === item} onClick={() => choose(item)}>{VIEW_LABELS[item]}</button>)}
          </div>
          <div className="gg-studio-zoom" role="group" aria-label="Encuadre">
            <button type="button" aria-label="Alejar" onClick={() => engine.current?.zoom(-0.105)}>−</button>
            <button type="button" aria-label="Acercar" onClick={() => engine.current?.zoom(0.105)}>+</button>
            <button type="button" onClick={reset}>Restablecer vista</button>
          </div>
        </div>
        <p className="gg-studio-note" id={`${id}-hint`}>{ready ? 'Giro por arrastre o con las vistas predefinidas.' : 'Vehículo de referencia · vista fija'}</p>
      </>}
      {inspection && showInspectionControls && <>
        <div className="gg-studio-inspection" hidden={!ready}>
          <label className="gg-studio-light">Posición de la luz
            <input type="range" min="0" max="100" step="1" value={Math.round(currentLight * 100)}
              onChange={(event) => applyLight(event.currentTarget.valueAsNumber / 100)} />
          </label>
          <div className="gg-studio-finish" role="group" aria-label="Comparación de acabados">
            {[false, true].map((next) => <button type="button" key={String(next)} aria-pressed={currentTreatment === next}
              onClick={() => { setCoating(next); onTreatedChange?.(next); }}>{next ? 'Con tratamiento' : 'Sin tratamiento'}</button>)}
          </div>
        </div>
        <p className="gg-studio-note">Visualización ilustrativa de los acabados.</p>
      </>}
      {status === 'fallback' && <p className="gg-studio-note gg-studio-fallback" role="status">La vista 3D no está disponible. Se muestra una imagen fija del vehículo.</p>}
    </div>
  );
}

function putHotspot(button: HTMLButtonElement | undefined, position: { x: number; y: number } | null) {
  if (!button) return;
  button.hidden = !position;
  if (!position) return;
  button.style.left = `${position.x}%`;
  button.style.top = `${position.y}%`;
  button.style.setProperty('--studio-anchor-x', `${position.x}cqw`);
  button.style.setProperty('--studio-anchor-y', `${position.y}cqh`);
  button.dataset.flip = position.x > 65 ? 'true' : 'false';
}
