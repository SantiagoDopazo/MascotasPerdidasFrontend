import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ZonePicker from "./ZonePicker.jsx";
import { initLocationPicker } from "./create/location-picker.js";
import { readPublicationData } from "./public-api.js";

export default function LocationField({ latitude, longitude, onChange, initialText = "", searchOutlet, prefix = "", title = "Marcá el lugar en el mapa" }) {
  const host = useRef(null);
  const status = useRef(null);
  const controls = useRef(null);
  const [ready, setReady] = useState(false);
  const [zone, setZone] = useState("");
  const [place, setPlace] = useState("");
  const [point, setPoint] = useState(null);
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const center = Number.isFinite(latitude) && Number.isFinite(longitude) ? { lat: latitude, lng: longitude } : null;
    return initLocationPicker(host.current, status.current, center, (lat, lng) => {
      const next = { latitude: lat, longitude: lng };
      onChange(null, next);
      setZone("");
      setResult(null);
      setFailed(false);
      setPlace("");
      setPoint(next);
    }, picker => {
      controls.current = picker;
      setReady(Boolean(picker));
    });
  }, [latitude, longitude, onChange]);

  useEffect(() => {
    if (!point) return;
    const request = new AbortController();
    readPublicationData("/api/public/zones/resolve?" + new URLSearchParams(point), request.signal)
      .then(data => {
        if (request.signal.aborted) return;
        setResult(data);
        const zone = data.exact && data.zones.length === 1 ? data.zones[0].id : null;
        setZone(zone || "");
        setPlace(zone ?? (data.areaId ? "area:" + data.areaId : ""));
        if (!data.exact || data.zones.length === 1) {
          onChange({ ...point, zoneId: zone }, point);
        }
      }).catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [point, attempt, onChange]);

  const single = result?.exact && result.zones.length === 1;
  const id = name => prefix + name;
  const selectedZone = result?.zones.find(item => item.id === zone);
  const resolvedLabel = selectedZone ? selectedZone.name + ", " + selectedZone.jurisdiction : result?.area;
  const search = <div className="form-group">
    <label htmlFor={id("zona")}>Buscar un lugar en el mapa (opcional)</label>
    {ready && <ZonePicker id={id("zona")} initialText={point ? (resolvedLabel || "") : initialText} selectedId={place} mapSearch onSelect={(id, entry) => {
      setPlace(id);
      if (!entry) return;
      controls.current.goTo(entry);
      setPoint(null);
      setZone("");
      setResult(null);
      setFailed(false);
      onChange(null, null);
    }} />}
  </div>;
  let message = "";
  if (failed) message = "No se pudo consultar la zona. Conservamos el punto marcado.";
  else if (point && !result) message = "Identificando la zona…";
  else if (single) message = "Barrio del punto marcado: " + result.zones[0].name + ", " + result.area + ".";
  else if (result?.exact) message = "El punto está en un límite compartido. Elegí el barrio que corresponde.";
  else if (result) message = result.area ? "Zona del punto marcado: " + result.area + "." : "Punto marcado fuera de las zonas identificadas.";
  return <>
    {searchOutlet ? createPortal(search, searchOutlet) : search}
    <div className="form-group location-field">
      <span className="form-label" id={id("map-title")}>{title}</span>
      <p id={id("map-help")} className="form-hint">Tocá el lugar en el mapa. También podés moverlo con las flechas y marcar el centro.</p>
      <div ref={host} data-map-id={id("location-map")} aria-labelledby={id("map-title")} aria-describedby={id("map-help")} />
      <button id={id("map-center")} type="button" className="btn btn-outline" disabled={!ready}
        onClick={() => controls.current.markCenter()}>Marcar el centro del mapa</button>
      <small ref={status} role="status">Cargando el mapa…</small>
      <p id={id("resolved-location")} className="form-hint" role="status">{message}</p>
      {result && !single && result.zones.length > 0 && <div>
        <label htmlFor={id("locality")}>Barrio o localidad del punto marcado</label>
        <select id={id("locality")} name="zoneId" required={result.exact} value={zone} onChange={event => {
          const selected = event.target.value;
          setZone(selected);
          setPlace(selected || (result.areaId ? "area:" + result.areaId : ""));
          onChange(!selected && result.exact ? null : { ...point, zoneId: selected || null }, point);
        }}>
          <option value="">{result.exact ? "Elegí el barrio" : "No sé la localidad"}</option>
          {result.zones.map(zone => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
        </select>
      </div>}
      {failed && <button type="button" className="btn btn-outline" onClick={() => {
        setFailed(false); setAttempt(value => value + 1);
      }}>Reintentar consulta de zona</button>}
    </div>
  </>;
}
