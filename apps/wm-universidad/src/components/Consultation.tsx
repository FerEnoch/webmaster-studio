import { useState } from 'react';
import { appUrl } from '@lib/urls';
import { campus, carreras, modes, monthly } from '../content/universidades';
import { admissionLink, detailLink } from '../lib/links';
const topics = [
  'Carreras y modalidades',
  'Requisitos de ingreso',
  'Aranceles y becas',
  'Visitas y videollamadas',
];
export default function Consultation() {
  const [index, setIndex] = useState(0),
    [topic, setTopic] = useState(0),
    [shown, show] = useState(false);
  const site = campus[index];
  return (
    <section className="consult">
      <h2>Consulta simulada</h2>
      <p>
        La respuesta se prepara en esta página. No se envían datos ni se inicia una conversación real.
      </p>
      <div className="consult-fields">
        <label className="control">
          Campus
          <select
            value={index}
            onChange={(e) => {
              setIndex(+e.target.value);
              show(false);
            }}
          >
            {campus.map((s, i) => (
              <option key={s.code} value={i}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="control">
          Tema
          <select
            value={topic}
            onChange={(e) => {
              setTopic(+e.target.value);
              show(false);
            }}
          >
            {topics.map((t, i) => (
              <option key={t} value={i}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button className="button" onClick={() => show(true)}>
        Ver respuesta →
      </button>
      {shown && (
        <div role="status" className="response">
          <h3>{site.name}</h3>
          {carreras
            .filter((c) => c.sede === site.name)
            .map((c) => (
              <div key={c.id}>
                <a className="textlink" href={detailLink(c)}>
                  {c.title} ↗
                </a>
                <p>
                  {
                    [
                      modes(c) + ' · ' + c.years + ' años',
                      c.points.join(' · '),
                      monthly(c.fee),
                      c.modalidades
                        .map((m) =>
                          m === 'online' ? 'Online: videollamada' : 'Presencial: visita guiada',
                        )
                        .join(' · '),
                    ][topic]
                  }
                </p>
                <a
                  className="textlink"
                  href={admissionLink(c, undefined, topic === 2 ? 'becas' : 'admision')}
                >
                  {topic === 2 ? 'Simular una beca' : 'Consultar admisión'} ↗
                </a>
              </div>
            ))}
        </div>
      )}
      <a className="textlink" href={appUrl('/campus')}>
        Recorrido de campus ↗
      </a>
    </section>
  );
}
