import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { List } from "@lib/selection";
import { toggle, useSelection } from "@lib/selectionStore";
import { appUrl } from "@lib/urls";
import { img } from "@lib/media";
import { ars, byId, condition, detailPath, km, nameOf, spec, stock, type Auto } from "../content/inventory";
import Icon from "./Icon";

export function Actions({
  auto,
  onlySave = false,
  short = false,
}: {
  auto: Auto;
  onlySave?: boolean;
  short?: boolean;
}) {
  const { saved, compare } = useSelection();
  const liked = saved.includes(auto.id),
    added = compare.includes(auto.id);
  const label = liked ? "Quitar de favoritos" : "Guardar";
  return (
    <div className="actions">
      <button
        type="button"
        className="save"
        title={label}
        aria-label={`${label} ${nameOf(auto)}`}
        aria-pressed={liked}
        onClick={() => toggle("saved", auto.id)}
      >
        <Icon name="heart" />
      </button>
      {!onlySave && (
        <button
          type="button"
          className="compare-add"
          aria-pressed={added}
          title="Comparar"
          aria-label={`${added ? "Quitar del comparador" : "Comparar"} ${nameOf(auto)}`}
          onClick={() => toggle("compare", auto.id)}
        >
          <Icon name={added ? "check" : "compare"} />
          {!short && (added ? "En comparación" : "Comparar")}
        </button>
      )}
    </div>
  );
}

type Row = {
  label: string;
  read: (auto: Auto) => string | undefined;
  numeric?: (auto: Auto) => number | undefined;
  best?: string;
};
const rows: Row[] = [
  { label: "Precio · ARS", read: (a) => ars(a.precio), numeric: (a) => a.precio, best: "Menor precio" },
  { label: "Condición", read: condition },
  { label: "Año", read: (a) => String(a.anio) },
  {
    label: "Kilometraje",
    read: (a) => (a.estado === "Usado" ? km(a.km) : "No corresponde"),
    numeric: (a) => (a.estado === "Usado" ? a.km : undefined),
    best: "Menor kilometraje usado",
  },
  { label: "Energía", read: (a) => a.combustible },
  {
    label: "Motor",
    read: (a) => spec(a, "Motor") ?? (a.combustible === "Eléctrico" ? "Eléctrico" : undefined),
  },
  {
    label: "Potencia",
    read: (a) => spec(a, "Potencia"),
    numeric: (a) => quantity(a, "Potencia", "CV"),
    best: "Mayor potencia",
  },
  { label: "Autonomía", read: (a) => spec(a, "Autonomía"), numeric: (a) => quantity(a, "Autonomía", "km") },
  ...["Tracción", "Caja", "Carga", "Airbags", "Puertas", "Garantía", "Entrega"].map((label) => ({
    label,
    read: (a: Auto) => spec(a, label),
  })),
  { label: "Color publicado", read: (a) => a.color },
  { label: "Zona", read: (a) => a.sucursal },
  { label: "Cuota de referencia¹", read: (a) => ars(a.cuota) },
  { label: "Equipamiento y condiciones", read: (a) => a.highlights.join(" · ") },
  { label: "Historial", read: (a) => (a.estado === "Usado" ? a.historial.join(" ") : "No corresponde") },
];
function quantity(a: Auto, label: string, unit: string) {
  const value = spec(a, label);
  return value?.endsWith(" " + unit) ? Number.parseFloat(value) : undefined;
}
function FaceOff({ cars }: { cars: Auto[] }) {
  const [different, set] = useState(false);
  return (
    <>
      <label className="difference">
        <input type="checkbox" checked={different} onChange={(e) => set(e.target.checked)} /> Solo diferencias
      </label>
      {cars.length === 3 && (
        <p className="matrix-hint fine">Desplaza la tabla hacia los lados para ver las tres columnas.</p>
      )}
      <div className="matrix" role="region" aria-label="Comparación de vehículos" tabIndex={0}>
        <table
          style={{ minWidth: `${145 + cars.length * 209}px`, "--columns": cars.length } as CSSProperties}
        >
          <thead>
            <tr>
              <th scope="col">Vehículo</th>
              {cars.map((a) => (
                <th scope="col" key={a.id}>
                  <img alt="" src={img(a.foto, true)} />
                  <a href={appUrl(detailPath(a))}>{nameOf(a)} ↗</a>
                  <small>{a.version}</small>
                  <div className="split">
                    <Actions auto={a} onlySave />
                    <button
                      className="text-link"
                      aria-label={`Quitar ${nameOf(a)}`}
                      onClick={() => toggle("compare", a.id)}
                    >
                      Quitar
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const values = cars.map(row.read);
              if (values.every((v) => v === undefined) || (different && new Set(values).size === 1))
                return null;
              const nums = cars.map((c) => row.numeric?.(c));
              const valid = nums.filter((n): n is number => n !== undefined && Number.isFinite(n));
              const max = Math.max(...valid),
                min = Math.min(...valid);
              return (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {cars.map((a, i) => {
                    const n = nums[i];
                    return (
                      <td key={a.id}>
                        {values[i] ??
                          ((row.label === "Caja" && a.combustible === "Eléctrico") ||
                          (row.label === "Carga" && a.combustible !== "Eléctrico")
                            ? "No corresponde"
                            : "Sin datos")}
                        {n !== undefined && valid.length > 1 && max > 0 && (
                          <>
                            <svg viewBox="0 0 100 3" aria-hidden="true">
                              <rect width="100" height="3" fill="#d4d6d6" />
                              <rect width={(100 * n) / max} height="3" fill="#363c44" />
                            </svg>
                            {max !== min && row.best && n === (row.label === "Potencia" ? max : min) && (
                              <small className="best">{row.best}</small>
                            )}
                            {row.label === "Precio · ARS" && n > min && (
                              <small>+ {ars(n - min)} sobre el menor precio</small>
                            )}
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="fine">
        ¹ Importe publicado sin tasa ni plazo especificados. No equivale a la cuota calculada. Las fotografías
        ilustran cada modelo.
      </p>
    </>
  );
}

export default function Selection() {
  const { saved, compare, message, temporary } = useSelection();
  const [mode, open] = useState<List>("saved"),
    [small, minimize] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const cars = compare.map((id) => byId(id)!);
  function display(list: List) {
    open(list);
    if (!ref.current?.open) ref.current?.showModal();
  }
  useEffect(() => {
    const dialog = ref.current!;
    const close = () => dialog.close();
    document.addEventListener("astro:before-swap", close);
    return () => document.removeEventListener("astro:before-swap", close);
  }, []);
  useEffect(() => {
    minimize(false);
  }, [compare.length, message]);
  return (
    <>
      <button
        className="heart-count"
        onClick={() => display("saved")}
        aria-label={`Favoritos: ${saved.length}`}
      >
        <Icon name="heart" />
        <b>{saved.length}</b>
      </button>
      {cars.length > 0 && (
        <aside className={`tray ${small ? "minimized" : ""}`} aria-label="Unidades para comparar">
          {!small && (
            <>
              <div className="tray-items">
                {cars.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => toggle("compare", a.id)}
                    aria-label={`Quitar ${nameOf(a)} del comparador`}
                  >
                    <img src={img(a.foto, true)} alt="" />
                    <span>{a.modelo}</span>
                    <Icon name="close" size={16} />
                  </button>
                ))}
              </div>
              {message && <span role="status">{message}</span>}
            </>
          )}
          <button className="btn primary" onClick={() => display("compare")}>
            {cars.length < 2 ? "Añadir otro" : "Comparar"} · {cars.length}/3
          </button>
          <button
            className="square"
            aria-label={small ? "Expandir bandeja" : "Reducir bandeja"}
            onClick={() => minimize(!small)}
          >
            {small ? "+" : "−"}
          </button>
        </aside>
      )}
      <dialog
        ref={ref}
        className="selection light"
        aria-labelledby="selection-title"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div>
          <div className="split">
            <h2 id="selection-title">{mode === "saved" ? "Favoritos" : "Cara a cara"}</h2>
            <button className="square" aria-label="Cerrar" onClick={() => ref.current?.close()}>
              <Icon name="close" />
            </button>
          </div>
          <div className="choices">
            <button aria-pressed={mode === "saved"} onClick={() => open("saved")}>
              Guardados · {saved.length}
            </button>
            <button aria-pressed={mode === "compare"} onClick={() => open("compare")}>
              Comparador · {cars.length}/3
            </button>
          </div>
          {message && <p role="status">{message}</p>}
          {temporary && (
            <p className="fine">
              El almacenamiento local está bloqueado. La selección solo dura mientras navegas en esta pestaña.
            </p>
          )}
          {mode === "saved" ? (
            <div className="saved-list">
              {!saved.length && (
                <p>
                  Usa el corazón de una ficha para guardarla aquí.{" "}
                  <a className="text-link" href={appUrl("/usados")}>
                    Ver usados ↗
                  </a>
                </p>
              )}
              {saved.map((id) => {
                const a = byId(id)!;
                return (
                  <article key={id}>
                    <a href={appUrl(detailPath(a))}>
                      <img src={img(a.foto, true)} alt="" />
                      <span>
                        <strong>{nameOf(a)}</strong> {a.version}
                        <br />
                        {ars(a.precio)} · {condition(a)}
                      </span>
                    </a>
                    <Actions auto={a} />
                  </article>
                );
              })}
            </div>
          ) : (
            <>
              {cars.length < 3 && (
                <label className="field">
                  Añadir vehículo
                  <select value="" onChange={(e) => toggle("compare", e.target.value)}>
                    <option value="" disabled>
                      Elegir una unidad
                    </option>
                    {stock
                      .filter((a) => !compare.includes(a.id))
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {nameOf(a)} {a.version}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              {cars.length >= 2 ? (
                <FaceOff cars={cars} />
              ) : (
                <p>
                  Selecciona al menos dos vehículos para comparar.{" "}
                  {cars[0] && (
                    <button className="text-link" onClick={() => toggle("compare", cars[0].id)}>
                      Quitar {nameOf(cars[0])}
                    </button>
                  )}
                </p>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
