import { useState } from 'react';
import { appUrl } from '@lib/urls';
import { becas, campus, carreras, cumulative, recorrido, visitDuration } from '../content/universidades';
import { admissionLink, detailLink } from '../lib/links';
import Model from './Model';

export default function CampusExplorer({ tour = false }: { tour?: boolean }) {
  const [index, select] = useState(-1);
  const site = campus[index];
  const stop = recorrido[index];
  const active = site ? carreras.filter((c) => c.sede === site.name) : [];
  const reset = (
    <button className="reset" onClick={() => select(-1)} disabled={index === -1}>
      <span aria-hidden="true">↺</span> Vista general
    </button>
  );
  return (
    <div className={tour ? 'tour wrap' : 'hero wrap'}>
      {tour ? (
        <section className="tour-info">
          <p className="eyebrow">
            <span className="dot" /> Campus · Visita guiada
          </p>
          <h1>Recorrido de campus</h1>
          <ol className="stops">
            {recorrido.map((s, i) => (
              <li key={s.id}>
                <button aria-pressed={index === i} onClick={() => select(i)}>
                  <span className="mono">0{i + 1}</span>
                  {s.title}
                  <small>{s.minutes} min</small>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <div className="hero-copy">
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
      <div className="board">
        <div className="figure-caption">
          <span>FIG. {tour ? '02' : '01'} &nbsp; / &nbsp; Maqueta conceptual</span>
          <span className="cross" aria-hidden="true">
            +
          </span>
        </div>
        <Model index={index} select={select} tour={tour} />
        <div className="board-nav">
          {tour ? (
            <span className="mono">Ruta · {recorrido.length} paradas</span>
          ) : (
            <div className="campus-tabs">
              {campus.map((s, i) => (
                <button key={s.code} aria-pressed={index === i} onClick={() => select(i)}>
                  {s.name.slice(7)}
                </button>
              ))}
            </div>
          )}
          {reset}
        </div>
      </div>
      {tour ? (
        <div className="route-caption">
          <div aria-live="polite">
            <p className="eyebrow">
              {stop ? 'Parada 0' + (index + 1) + ' · ' + stop.minutes + ' min' : 'Itinerario conceptual'}
            </p>
            <h2>{stop?.title ?? 'La visita de ' + visitDuration + ' minutos'}</h2>
            <p>
              {stop?.description ??
                'Cinco paradas ilustran una visita universitaria. El plano reúne espacios de las tres sedes y no representa ubicaciones reales.'}
            </p>
          </div>
          <div>
            <div className="journey">
              <span>
                {cumulative(index)} de {visitDuration} min
              </span>
              <progress value={cumulative(index)} max={visitDuration} />
            </div>
            <div className="actions">
              <button className="textlink" disabled={index < 0} onClick={() => select(index - 1)}>
                ← Anterior
              </button>
              {index < recorrido.length - 1 ? (
                <button className="button" onClick={() => select(index + 1)}>
                  {index < 0 ? 'Iniciar recorrido' : 'Siguiente'} →
                </button>
              ) : (
                <button className="button" onClick={() => select(-1)}>
                  Reiniciar
                </button>
              )}
            </div>
            {index < recorrido.length - 1 && (
              <p className="fine">A continuación: {recorrido[index + 1].title}</p>
            )}
            <a className="textlink" href={appUrl('/admision#admision')}>
              Consultar agenda de visitas ↗
            </a>
          </div>
        </div>
      ) : (
        <div className="map-caption" aria-live="polite">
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
                    {c.title} ↗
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
                <b aria-hidden="true">＋</b> Cada edificio muestra las carreras y los espacios de una
                sede.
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
