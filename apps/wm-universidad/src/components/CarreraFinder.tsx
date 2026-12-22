import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  areas,
  carreras,
  degreeById,
  filterDegrees,
  readAdmission,
  sedes,
  selection,
  type Carrera,
  type Filters,
} from '../content/universidades';
import Atlas from './Atlas';
import Orientation from './Orientation';
import Comparison, { Tray } from './Comparison';
import DegreeDetail, { DegreeLine, type DegreeActions } from './DegreeDetail';

// Shared across Astro client navigations only. Never write choices to browser storage.
const empty: string[] = [];
let chosen = empty;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function update(next: string[]) {
  chosen = selection(next);
  listeners.forEach((fn) => fn());
}

export default function CarreraFinder({ initialAtlas = false }: { initialAtlas?: boolean }) {
  const [atlas, show] = useState(initialAtlas);
  const [filters, filter] = useState<Filters>({});
  const [active, set] = useState(carreras[0].id);
  const [detail, open] = useState<Carrera | null>(null);
  const selected = useSyncExternalStore(
    subscribe,
    () => chosen,
    () => empty,
  );
  const results = filterDegrees(filters);
  const actions: DegreeActions = {
    selected,
    open,
    toggle: (c) =>
      update(chosen.includes(c.id) ? chosen.filter((id) => id !== c.id) : [...chosen, c.id]),
  };
  const reset = () => {
    filter({});
    set(carreras[0].id);
  };
  useEffect(() => {
    const current = readAdmission(location.search);
    if (location.search && !current.invalid) {
      set(current.id);
      open(degreeById(current.id)!);
    }
  }, []);
  function close() {
    open(null);
    if (location.search) history.replaceState(history.state, '', location.pathname + location.hash);
  }
  return (
    <>
      <div id="buscador" className="finder">
        <div className="view-switch">
          <div className="segmented">
            {['Listado', 'Atlas'].map((label, i) => (
              <button key={label} aria-pressed={atlas === !!i} onClick={() => show(!!i)}>
                {label}
              </button>
            ))}
          </div>
          <span role="status">
            {results.length} {results.length === 1 ? 'carrera coincide' : 'carreras coinciden'} con el
            filtro
          </span>
          {selected.length > 0 && (
            <a className="textlink" href="#seleccion">
              Selección ({selected.length}) ↓
            </a>
          )}
          <button className="reset" onClick={reset}>
            ↺ Restablecer
          </button>
        </div>
        <div className="filters">
          <label className="control">
            Búsqueda
            <input
              type="search"
              placeholder="Carrera o tema"
              value={filters.query ?? ''}
              onChange={(e) => filter({ ...filters, query: e.target.value })}
            />
          </label>
          {(
            [
              ['sede', 'Campus', sedes],
              ['mode', 'Modalidad', ['presencial', 'online']],
              ['area', 'Área de estudio', areas],
            ] as const
          ).map(([key, title, values]) => (
            <label className="control" key={key}>
              {title}
              <select
                value={filters[key] ?? ''}
                onChange={(e) => filter({ ...filters, [key]: e.target.value })}
              >
                <option value="">{key === 'sede' ? 'Todos' : 'Todas'}</option>
                {values.map((value) => (
                  <option value={value} key={value}>
                    {value.charAt(0).toUpperCase() + value.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {results.length === 0 ? (
          <div className="empty">
            <h3>Sin coincidencias</h3>
            <p>
              Ninguna carrera reúne estos criterios: {Object.values(filters).filter(Boolean).join(' · ')}
              .
            </p>
            <button className="button" onClick={reset}>
              Ver todas las carreras
            </button>
          </div>
        ) : atlas ? (
          <Atlas
            results={results}
            active={results.find((c) => c.id === active) ?? results[0]}
            set={set}
            actions={actions}
          />
        ) : (
          <ul className="degrees">
            {results.map((c) => (
              <DegreeLine degree={c} actions={actions} key={c.id} />
            ))}
          </ul>
        )}
        <p className="fine">
          Aranceles finales con IVA incluido. Para la cursada online el campus es solo una referencia. Se
          pueden comparar hasta tres carreras.
        </p>
      </div>
      <Tray actions={actions} clear={() => update([])} />
      <Comparison actions={actions} />
      <Orientation
        actions={actions}
        all={() => {
          reset();
          show(false);
        }}
      />
      {detail && <DegreeDetail degree={detail} actions={actions} close={close} />}
    </>
  );
}
