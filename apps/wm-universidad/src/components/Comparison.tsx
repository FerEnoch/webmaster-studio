import { useState } from 'react';
import {
  becas,
  carreras,
  degreeById,
  formatMoney,
  monthly,
  modes,
  type Carrera,
  type Grant,
} from '../content/universidades';
import { admissionLink } from '../lib/links';
import { colorOf, type DegreeActions } from './DegreeDetail';
import { useScenario } from './Fees';

export function Tray({ actions, clear }: { actions: DegreeActions; clear: () => void }) {
  const degrees = actions.selected.map((id) => degreeById(id)!);
  if (!degrees.length) return null;
  return (
    <aside id="seleccion" className="tray" aria-label="Carreras seleccionadas">
      <b className="mono" role="status">
        {degrees.length} de 3 carreras
      </b>
      <div className="choices">
        {degrees.map((c) => (
          <button key={c.id} aria-label={'Quitar ' + c.title} onClick={() => actions.toggle(c)}>
            {c.short} ×
          </button>
        ))}
      </div>
      {degrees.length > 1 && <a href="#comparacion">Ver comparación ↓</a>}
      <button onClick={clear}>Limpiar</button>
      {degrees.length === 3 && <small>Límite alcanzado. Quita una carrera para agregar otra.</small>}
    </aside>
  );
}

export default function Comparison({ actions }: { actions: DegreeActions }) {
  const [diff, onlyDiff] = useState(false);
  const { grant, choose, program, slider, calculate } = useScenario();
  const list = actions.selected.map((id) => degreeById(id)!);
  if (list.length < 2) return null;
  const max = Math.max(...carreras.map((c) => c.fee));
  const monthlyFees = list.map((c) => calculate(c).net);
  const spread = Math.max(...monthlyFees) - Math.min(...monthlyFees);
  const rows: [string, (c: Carrera) => string][] = [
    ['Arancel mensual', (c) => monthly(c.fee)],
    ['Duración', (c) => c.years + ' años'],
    ['Cursada', modes],
    ['Campus', (c) => c.sede],
    ['Área', (c) => c.area],
    ['Campo profesional', (c) => c.salida],
    ['Requisitos', (c) => c.points.join(' · ')],
    ['Ejes de estudio', (c) => c.plan.join(' · ')],
  ];
  if (grant !== 'ninguna') rows.splice(1, 0, ['Con beca', (c) => monthly(calculate(c).net)]);
  return (
    <section id="comparacion" className="comparison">
      <div className="section-title">
        <h2>Comparación lado a lado</h2>
        <label className="check">
          <input type="checkbox" checked={diff} onChange={(e) => onlyDiff(e.target.checked)} /> Solo
          diferencias
        </label>
      </div>
      <div className="scenario">
        <label>
          Escenario común{' '}
          <select value={grant} onChange={(e) => choose(e.target.value as Grant)}>
            {becas.map((b) => (
              <option value={b.id} key={b.id}>
                {b.title}
                {b.rate ? ' · ' + (b.id === 'economica' ? 'hasta ' : '') + b.rate + ' %' : ''}
              </option>
            ))}
          </select>
        </label>
        {slider}
        <p role="status">
          Diferencia mensual {list.length > 2 ? 'entre extremos ' : ''}
          <b>{formatMoney(spread)}</b>
        </p>
      </div>
      {grant !== 'ninguna' && (
        <p className="fine">Simulación sin garantía de asignación. {program.terms}</p>
      )}
      <table>
        <caption>Valores finales con IVA incluido · {list.length} carreras</caption>
        <thead>
          <tr>
            <th scope="col">Referencia</th>
            {list.map((c) => (
              <th style={colorOf(c)} key={c.id} scope="col">
                <i />
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows
            .filter(([, value]) => !diff || new Set(list.map(value)).size > 1)
            .map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {list.map((c) => (
                  <td style={colorOf(c)} key={c.id}>
                    <span className="mobile-id" aria-hidden="true">
                      {c.short}
                    </span>
                    <div>
                      {value(c)}
                      {(label === 'Arancel mensual' || label === 'Con beca') && (
                        <span
                          className="bar"
                          style={{
                            width: ((label === 'Con beca' ? calculate(c).net : c.fee) / max) * 100 + '%',
                          }}
                        />
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          <tr>
            <th scope="row">Consultas</th>
            {list.map((c) => (
              <td key={c.id}>
                <span className="mobile-id" aria-hidden="true">
                  {c.short}
                </span>
                <div className="table-actions">
                  <button onClick={() => actions.open(c)}>Ver plan</button>
                  <a href={admissionLink(c, undefined, 'becas')}>Becas ↗</a>
                  <a href={admissionLink(c)}>Admisión ↗</a>
                  <button onClick={() => actions.toggle(c)}>Quitar ×</button>
                </div>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </section>
  );
}
