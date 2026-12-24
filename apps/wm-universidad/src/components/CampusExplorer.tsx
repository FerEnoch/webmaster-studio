import { useState } from 'react';
import { appUrl } from '@lib/urls';
import {
  becas, campus, campusOverview, carreras, cumulative, recorrido, tourOverview, visitDuration,
} from '../content/universidades';
import { admissionLink, detailLink } from '../lib/links';

const photo = (file: string, width: number) => appUrl(`/images/campus/${file}-${width}.webp`);
const numberLabel = (value: number) => String(value).padStart(2, '0');
const campusViews = [
  { name: 'Vista general', view: campusOverview },
  ...campus.map(({ name, view }) => ({ name: name.replace('Campus ', ''), view })),
];

export default function CampusExplorer({ tour = false }: { tour?: boolean }) {
  // Position zero is the opening photograph in both galleries.
  const [position, select] = useState(0);
  const site = tour ? undefined : campus[position - 1];
  const stop = tour ? recorrido[position - 1] : undefined;
  const view = tour ? stop?.view ?? tourOverview : campusViews[position].view;
  const elapsed = cumulative(position - 1);
  const nextStop = recorrido[position];
  const active = site ? carreras.filter((c) => c.sede === site.name) : [];
  return (
    <div className={tour ? 'tour wrap' : 'hero'}>
      {tour ? (
        <section className="tour-info">
          <p className="eyebrow">
            <span className="dot" /> Campus · Visita guiada
          </p>
          <h1>Recorrido por el campus</h1>
          <ol className="stops" aria-label="Paradas de la visita">
            {recorrido.map((s, i) => (
              <li key={s.id}>
                <button aria-pressed={position === i + 1} onClick={() => select(i + 1)}>
                  <img src={photo(s.view.file, 180)} alt="" width="180" height="120" />
                  <span className="mono">{numberLabel(i + 1)}</span>
                  <span className="stop-name">{s.title}</span>
                  <small>{s.minutes} min</small>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <div className="hero-copy wrap">
          <p className="eyebrow">
            <span className="dot" /> Atlas académico
          </p>
          <h1>
            Universidad <em>Alta</em>
          </h1>
          <p className="lead">
            La oferta de grado reúne seis carreras en tres campus con opciones de cursada presencial y
            online.
          </p>
          <div className="actions">
            <a className="button" href={appUrl('/carreras')}>
              Ver carreras <span aria-hidden="true">↗</span>
            </a>
            <a className="textlink" href={appUrl('/campus')}>
              Visita guiada <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      )}
      <div className="campus-gallery">
        <figure aria-label="Fotografías del campus">
          <img
            key={view.file}
            src={photo(view.file, 1440)}
            srcSet={`${photo(view.file, 720)} 720w, ${photo(view.file, 1440)} 1440w`}
            sizes={tour ? '(max-width: 870px) 90vw, (max-width: 1850px) 54vw, 990px' : '100vw'}
            width="1440"
            height="960"
            fetchPriority="high"
            alt={view.alt}
          />
          <figcaption>
            {tour ? (
              <>
                <span>{stop ? `${numberLabel(position)} / ${numberLabel(recorrido.length)}` : 'Inicio'}</span>
                {stop ? `${stop.minutes} min en esta parada` : 'Acceso principal'}
              </>
            ) : (
              <>
                <span>{numberLabel(position + 1)}</span>
                {campusViews[position].view.caption}
              </>
            )}
          </figcaption>
        </figure>
        {tour ? (
          <div className="tour-controls">
            {stop ? (
              <>
                <button className="reset" onClick={() => select(0)}>
                  <span aria-hidden="true">↺</span> Vista general
                </button>
                <button className="textlink" onClick={() => select(position - 1)}>
                  ← Anterior
                </button>
              </>
            ) : (
              <span className="fine">{recorrido.length} paradas · {visitDuration} min</span>
            )}
            {nextStop ? (
              <button className="button" onClick={() => select(position + 1)}>
                {stop ? 'Siguiente' : 'Iniciar recorrido'} →
              </button>
            ) : (
              <button className="button" onClick={() => select(0)}>
                Reiniciar
              </button>
            )}
          </div>
        ) : (
          <div className="campus-tabs wrap" role="group" aria-label="Vistas del campus">
            {campusViews.map(({ name, view }, i) => (
              <button key={view.file} aria-pressed={position === i} onClick={() => select(i)}>
                <img src={photo(view.file, 180)} alt="" width="180" height="120" />
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      {tour ? (
        <div className="route-caption">
          <div aria-live="polite">
            <h2>{stop?.title ?? 'La visita guiada'}</h2>
            <p>
              {stop?.description ??
                'De la plaza de entrada al comedor, el recorrido reúne espacios de las tres sedes en fotografías ilustrativas.'}
            </p>
          </div>
          <div>
            <div className="journey">
              <span>
                {elapsed} de {visitDuration} min
              </span>
              <progress aria-label="Minutos de la visita" value={elapsed} max={visitDuration} />
            </div>
            {nextStop && <p className="fine">A continuación: {nextStop.title}</p>}
            <a className="textlink" href={appUrl('/admision#admision')}>
              Consultar agenda de visitas ↗
            </a>
          </div>
        </div>
      ) : (
        <div className="map-caption wrap" aria-live="polite">
          {site ? (
            <>
              <div>
                <p className="eyebrow">
                  {site.name} / {site.title}
                </p>
                <p>{site.copy}</p>
              </div>
              <div className="site-links">
                {active.map((c) => (
                  <a key={c.id} href={detailLink(c)}>
                    <i style={{ background: c.color }} />
                    <span>{c.title}&nbsp;↗</span>
                  </a>
                ))}
              </div>
              <a className="textlink" href={admissionLink(active[0])}>
                Consultar visita ↗
              </a>
            </>
          ) : (
            <>
              <span className="map-note">
                <b aria-hidden="true">＋</b> Las fotografías ilustran los espacios de las tres sedes.
              </span>
              <div className="map-stats">
                <span>
                  <b>{carreras.length}</b> carreras
                </span>
                <span>
                  <b>{campus.length}</b> campus
                </span>
                <a href={appUrl('/admision#becas')}>
                  <b>{becas.length - 1}</b> becas ↗
                </a>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
