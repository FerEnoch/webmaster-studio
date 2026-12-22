import { appUrl } from "@lib/urls";
import { img } from "@lib/media";
import { ars, condition, detailPath, km, nameOf, spec, type Auto } from "../content/inventory";
import { Actions } from "./Selection";
import Icon from "./Icon";

export default function Car({ auto: a }: { auto: Auto }) {
  const href = appUrl(detailPath(a));
  return (
    <article className="unit" id={`auto-${a.id}`} data-auto={a.id}>
      <a href={href} className="unit-photo" tabIndex={-1} aria-hidden="true">
        <img src={img(a.foto, true)} alt={a.fotoAlt} width="720" height="480" loading="lazy" />
        <span>
          {condition(a)} · {a.anio}
        </span>
      </a>
      <div className="unit-body">
        <h3>
          {nameOf(a)}
          <span className="sr-only">
            {" "}
            · {condition(a)} · {a.anio}
          </span>
        </h3>
        <p className="trim">{a.version}</p>
        <div className="unit-spec">
          {a.estado === "Usado" ? (
            <>
              <span>{km(a.km)}</span>
              <span>{a.caja}</span>
              <span>{a.combustible}</span>
            </>
          ) : (
            <>
              <span>{spec(a, "Motor") ?? a.combustible}</span>
              <span>{spec(a, "Potencia")}</span>
              <span>{spec(a, "Tracción")}</span>
            </>
          )}
        </div>
        <div className="unit-money">
          <b>{ars(a.precio)}</b> <small>ARS</small>
          <p className="fine">Cuota de referencia: {ars(a.cuota)}</p>
        </div>
        <div className="split">
          <a className="text-link" href={href}>
            Ver la ficha <Icon name="up" size={17} />
          </a>
          <Actions auto={a} />
        </div>
      </div>
    </article>
  );
}
