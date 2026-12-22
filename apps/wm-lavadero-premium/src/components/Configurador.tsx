import { useId, useState, type CSSProperties } from 'react';
import { addons, precio, PRECIOS, PRECIOS_ADDONS, SENIA_PORCENTAJE, servicios, tamanos } from '../content/lavadero-premium';
import { canSelectAddon, configuratorSelection, encodeQuote, quoteSelection, toggleQuoteAddon } from '../lib/cotizacion';
import { FINISH } from '../lib/studio/direction';
import Studio, { PAINTS, type HotspotId, type Paint, type StudioHotspot, type StudioStatus, type Treatment } from './Studio';

const paintIds = Object.keys(PAINTS) as Paint[];
const depositPercent = Math.round(SENIA_PORCENTAJE * 100);

function studioTreatment(id: string): Treatment {
  return Object.hasOwn(FINISH, id) ? id as Treatment : 'express';
}

export default function Configurador({ reservarUrl }: { reservarUrl: string }) {
  const id = useId();
  const [configuration, setConfiguration] = useState(configuratorSelection);
  const [paint, setPaint] = useState<Paint>('titanio');
  const [inspection, setInspection] = useState(false);
  const [studioStatus, setStudioStatus] = useState<StudioStatus>('loading');
  const { selection, size, service, base, extras, total, deposit } = quoteSelection(configuration);
  const { sizeId, serviceId, addonIds } = selection;
  const nivelId = studioTreatment(serviceId);
  const detailNote = `${id}-detail`;
  const hotspots: Partial<Record<HotspotId, StudioHotspot>> = Object.fromEntries(addons.map((item) => [item.id, {
    label: item.title,
    price: precio(PRECIOS_ADDONS[item.id]),
    selected: addonIds.includes(item.id),
    disabled: !canSelectAddon(item.id, serviceId),
    describedBy: item.id === 'detalle' ? detailNote : undefined,
  }]));

  function toggleAddon(addonId: string) {
    setConfiguration((previous) => toggleQuoteAddon(previous, addonId));
  }

  return (
    <div className="gg-configurator">
      <div className="gg-config-scene">
        <div className="gg-config-slate">
          <p className="gg-label">
            <span className="gg-config-slate-studio">Estudio de luz <span aria-hidden="true">/</span> </span>GT de referencia
            {studioStatus === 'ready' && !inspection && <span className="gg-config-gesture" aria-hidden="true">Giro con arrastre lateral.</span>}
          </p>
          <button className="gg-config-inspect" type="button" disabled={studioStatus !== 'ready'} aria-pressed={inspection}
            onClick={() => setInspection((value) => !value)}>Inspeccionar pintura</button>
        </div>
        <Studio kind="configurator" paint={paint} treatment={nivelId} hotspots={hotspots} onHotspotToggle={toggleAddon}
          inspection={inspection} onStatusChange={setStudioStatus} />
        <div className="gg-config-palette" hidden={studioStatus !== 'ready'}>
          <p><span className="gg-label" id={`${id}-paint`}>Pintura <span className="gg-config-paint-note">de muestra</span></span> <span>{PAINTS[paint].label}</span></p>
          <div className="gg-config-swatches" role="group" aria-labelledby={`${id}-paint`}>
            {paintIds.map((key) => (
              <button key={key} type="button" aria-pressed={key === paint} aria-label={PAINTS[key].label} title={PAINTS[key].label}
                style={{ '--swatch': PAINTS[key].hex } as CSSProperties} onClick={() => setPaint(key)} />
            ))}
          </div>
        </div>
      </div>

      <aside className="gg-summary" id="cotizacion" aria-labelledby={`${id}-summary`}>
        <h2 className="gg-display gg-secondary" id={`${id}-summary`}>Presupuesto</h2>
        <div role="status" aria-atomic="true">
          <dl className="gg-breakdown gg-tabular">
            <div><dt>{size.title} · {service.title}</dt><dd>{precio(base)}</dd></div>
            {extras.map(({ item, price }) => (
              <div key={item.id}><dt>{item.title}</dt><dd>{precio(price)}</dd></div>
            ))}
            <div className="gg-total"><dt>Total</dt><dd><span key={total}>{precio(total)}</span></dd></div>
            <div className="gg-deposit"><dt>Seña ({depositPercent}%)</dt><dd><span key={deposit}>{precio(deposit)}</span></dd></div>
          </dl>
        </div>
        <div className="gg-config-next">
          <a className="gg-btn gg-book" href={`${reservarUrl}?${encodeQuote(selection)}`}>Seguir en la reserva</a>
          <p className="gg-hint">La seña se descuenta del total. La reserva es de prueba y no genera cargos.</p>
        </div>
      </aside>

      <div className="gg-configurator-main">
        <fieldset className="gg-fieldset">
          <legend className="gg-label"><span>01</span> · Tu vehículo</legend>
          <div className="gg-config-sizes">
            {tamanos.map((item) => (
              <label className="gg-config-option" key={item.id}>
                <input type="radio" name={`${id}-vehicle`} value={item.id} checked={sizeId === item.id}
                  onChange={() => setConfiguration((previous) => ({ ...previous, sizeId: item.id }))} />
                <span>{item.title}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="gg-fieldset">
          <legend className="gg-label"><span>02</span> · Nivel de tratamiento</legend>
          <div className="gg-config-rows">
            {servicios.map((item) => (
              <label className="gg-config-option" key={item.id}>
                <input type="radio" name={`${id}-level`} value={item.id} checked={serviceId === item.id}
                  onChange={() => setConfiguration((previous) => quoteSelection({ ...previous, serviceId: item.id }).selection)} />
                <span>{item.title}</span><span className="gg-tabular">{precio(PRECIOS[item.id][sizeId])}</span>
              </label>
            ))}
          </div>
          <ul className="gg-config-benefits" aria-label={`Incluye ${service.title}`}>
            {service.points?.map((point) => <li key={point}>{point}</li>)}
          </ul>
        </fieldset>

        <fieldset className="gg-fieldset">
          <legend className="gg-label"><span>03</span> · Adicionales</legend>
          <div className="gg-config-rows">
            {addons.map((item) => (
              <label className="gg-config-option" key={item.id}>
                <input type="checkbox" value={item.id} checked={addonIds.includes(item.id)} disabled={!canSelectAddon(item.id, serviceId)}
                  aria-describedby={item.id === 'detalle' ? detailNote : undefined} onChange={() => toggleAddon(item.id)} />
                <span>{item.title}</span><span className="gg-tabular">+ {precio(PRECIOS_ADDONS[item.id])}</span>
              </label>
            ))}
          </div>
          <p className="gg-hint" id={detailNote}>Corrección + cerámico solo está disponible con Gloss Cerámica y se quita al cambiar de nivel.</p>
        </fieldset>
      </div>
    </div>
  );
}
