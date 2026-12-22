import { useEffect, useState } from 'react';
import {
  becas,
  carreras,
  degreeById,
  estimate,
  formatMoney,
  monthly,
  readAdmission,
  type Carrera,
  type Grant,
} from '../content/universidades';
import { admissionLink } from '../lib/links';

export function useScenario() {
  const [grant, choose] = useState<Grant>('ninguna');
  const [aid, adjust] = useState<number>(becas[2].rate);
  const program = becas.find((b) => b.id === grant)!;
  const slider =
    grant === 'economica' ? (
      <label className="slider">
        Reducción hipotética: <b>{aid} %</b>
        <input
          type="range"
          min={0}
          max={program.rate}
          step={1}
          value={aid}
          onChange={(e) => adjust(e.target.valueAsNumber)}
        />
      </label>
    ) : null;
  return {
    grant,
    choose,
    program,
    slider,
    calculate: (degree: Carrera) => estimate(degree, grant, aid),
  };
}
export function DegreeSelect({ degree, change }: { degree: Carrera; change: (c: Carrera) => void }) {
  return (
    <label className="control">
      Carrera
      <select value={degree.id} onChange={(e) => change(degreeById(e.target.value) ?? carreras[0])}>
        {carreras.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>
    </label>
  );
}
export default function Fees() {
  const [degree, change] = useState(carreras[0]);
  const { grant, choose, slider, calculate, program } = useScenario();
  useEffect(() => {
    change(degreeById(readAdmission(location.search).id)!);
    const sync = (e: Event) => {
      const value = degreeById((e as CustomEvent<string>).detail);
      if (value) change(value);
    };
    document.addEventListener('alta:degree', sync);
    return () => document.removeEventListener('alta:degree', sync);
  }, []);
  const { discount, net, percent } = calculate(degree);
  return (
    <div className="fees">
      <div>
        <DegreeSelect
          degree={degree}
          change={(c) => {
            change(c);
            document.dispatchEvent(new CustomEvent('alta:degree', { detail: c.id }));
          }}
        />
        <fieldset className="scholarships">
          <legend>Escenario mensual</legend>
          {becas.map((b) => (
            <label key={b.id}>
              <input
                type="radio"
                name="programa"
                value={b.id}
                checked={b.id === grant}
                onChange={() => choose(b.id)}
              />
              <span>{b.title}</span>
              <strong>
                {b.id === 'economica' ? 'Hasta ' : ''}
                {b.rate} %
              </strong>
            </label>
          ))}
        </fieldset>
        {slider}
      </div>
      <div className="calculation">
        <div aria-live="polite" aria-atomic="true">
          <span className="eyebrow">Arancel mensual resultante</span>
          <p className="total">{formatMoney(net)}</p>
          <svg className="fee-chart" viewBox="0 0 400 38" preserveAspectRatio="none" aria-hidden="true">
            <rect width="400" height="38" fill="#f4c447" />
            <rect width={(100 - percent) * 4} height="38" fill="#f9f6eb" />
          </svg>
          <div className="money-row">
            <span>Arancel sin beca</span>
            <b>{monthly(degree.fee)}</b>
          </div>
          <div className="money-row">
            <span>Reducción ({percent} %)</span>
            <b>{formatMoney(discount)}</b>
          </div>
          <p className="terms">{program.terms}</p>
        </div>
        <a className="button solar" href={admissionLink(degree)}>
          Ver admisión ↘
        </a>
      </div>
    </div>
  );
}
