import { useEffect, useRef, useState } from 'react';
import { appUrl } from '@lib/urls';
import { campus, recorrido } from '../content/universidades';
import { markers, focus, project, stations, viewFor } from '../lib/architecture';
import type { mountModel } from '../lib/renderer';

type Props = { index: number; select: (i: number) => void; tour?: boolean };
export default function Model({ index, select, tour = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof mountModel> | null>(null);
  const [ready, setReady] = useState(false);
  const selected = useRef(index);
  const points = tour ? stations : markers;
  const positions = points.map(project);
  const target = (i: number) => (tour ? stations : focus)[i];
  useEffect(() => {
    selected.current = index;
    engine.current?.move(
      target(index),
      tour ? -1 : index,
      matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
  }, [index, tour]);
  useEffect(() => {
    const element = canvas.current!,
      layer = overlay.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let closed = false,
      inView = false,
      pending = false,
      lost = false,
      unavailable = false;
    const visible = () => inView && !document.hidden;
    const apply = () =>
      engine.current?.move(target(selected.current), tour ? -1 : selected.current, reduced.matches);
    async function sync() {
      if (closed) return;
      engine.current?.setVisible(visible());
      if (engine.current || pending || !visible() || lost || unavailable) return;
      pending = true;
      try {
        const context = element.getContext('webgl2', {
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
        });
        if (!context) {
          unavailable = true;
          return;
        }
        const { mountModel } = await import('../lib/renderer');
        if (closed || lost || !visible() || context.isContextLost()) return;
        engine.current = mountModel(element, context, layer, select, tour);
        engine.current.move(
          target(selected.current),
          tour ? -1 : selected.current,
          reduced.matches,
          true,
        );
        setReady(true);
      } catch {
        engine.current?.dispose();
        engine.current = null;
        unavailable = true;
        setReady(false);
      } finally {
        pending = false;
      }
    }
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      engine.current?.dispose();
      engine.current = null;
      setReady(false);
    };
    const onRestored = () => {
      lost = false;
      unavailable = false;
      void sync();
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      void sync();
    });
    observer.observe(element);
    element.addEventListener('webglcontextlost', onLost);
    element.addEventListener('webglcontextrestored', onRestored);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', apply);
    const cleanup = () => {
      if (closed) return;
      closed = true;
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', apply);
      document.removeEventListener('astro:before-swap', cleanup);
      element.removeEventListener('webglcontextlost', onLost);
      element.removeEventListener('webglcontextrestored', onRestored);
      engine.current?.dispose();
      engine.current = null;
    };
    document.addEventListener('astro:before-swap', cleanup);
    return cleanup;
  }, [tour, select]);
  const view = viewFor(target(index), tour);
  useEffect(() => {
    if (!ready && overlay.current) {
      overlay.current.style.transform =
        'translate(' + view.x / 9 + '%,' + view.y / 6 + '%) scale(' + view.zoom + ')';
      overlay.current.style.setProperty('--pin-scale', String(1 / view.zoom));
    }
  }, [ready, view.x, view.y, view.zoom]);
  return (
    <div className="model" data-engine={ready ? 'webgl' : 'svg'}>
      <svg viewBox="0 0 900 600" className="survey" aria-hidden="true">
        <defs>
          <pattern id="isometric-grid" width="87" height="49" patternUnits="userSpaceOnUse">
            <path d="M0 0L87 49M87 0L0 49" stroke="currentColor" strokeWidth=".7" fill="none" />
          </pattern>
        </defs>
        <path fill="url(#isometric-grid)" d="M0 0H900V600H0Z" />
        <path
          d="M31 160L655 512M150 552L848 160M92 394L741 28M443 26V580"
          fill="none"
          stroke="currentColor"
          strokeDasharray="6 6"
        />
      </svg>
      <canvas ref={canvas} aria-hidden="true" />
      <div ref={overlay} className="projection">
        <img width="900" height="600" alt="" src={appUrl('/campus.svg')} className="plate" />
        {tour && (
          <svg viewBox="0 0 900 600" aria-hidden="true" className="route-line">
            {['#fff', '#183fc3'].map((stroke, i) => (
              <polyline
                key={stroke}
                points={positions.map((p) => p.join(',')).join(' ')}
                fill="none"
                stroke={stroke}
                strokeWidth={i ? 4 : 9}
                strokeDasharray={i ? '10 6' : undefined}
              />
            ))}
            <polyline
              key={index}
              className="trace"
              pathLength="1"
              points={positions
                .slice(0, index + 1)
                .map((p) => p.join(','))
                .join(' ')}
              fill="none"
              stroke="#ebad22"
              strokeWidth="5"
            />
          </svg>
        )}
        {positions.map(([x, y], i) => (
          <button
            key={i}
            style={{ left: x / 9 + '%', top: y / 6 + '%' }}
            className={'marker' + (tour ? ' station' : '')}
            onClick={() => select(i)}
            aria-pressed={index === i}
            tabIndex={index >= 0 && index !== i ? -1 : 0}
            aria-label={
              tour ? 'Parada ' + (i + 1) + ': ' + recorrido[i].title : 'Explorar ' + campus[i].name
            }
          >
            <span>
              {tour ? (
                i + 1
              ) : (
                <>
                  <b>{campus[i].code}</b>
                  {campus[i].name.slice(7)}
                </>
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
