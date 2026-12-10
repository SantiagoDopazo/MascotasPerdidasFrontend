import { useEffect, useRef, useState } from "react";
import ZonePicker from "./ZonePicker.jsx";
import { openStreetMap } from "./create/location-picker.js";
import { readPublicationData } from "./public-api.js";

export default function SightingLocation({ latitude, longitude, onChange }) {
  const host = useRef(null);
  const status = useRef(null);
  const controls = useRef(null);
  const [ready, setReady] = useState(false);
  const [place, setPlace] = useState("");
  const [point, setPoint] = useState(null);
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const element = document.createElement("div");
    element.className = "sighting-map";
    element.setAttribute("aria-label", "Mapa del avistamiento");
    host.current.append(element);
    const center = Number.isFinite(latitude) && Number.isFinite(longitude) ? [latitude, longitude] : null;
    openStreetMap(element, (latitude, longitude) => {
      onChange(null);
      setResult(null);
      setFailed(false);
      setPlace("");
      setPoint({ latitude, longitude });
    }, status.current, center).then(map => {
      if (!active) return map.remove();
      controls.current = map;
      setReady(true);
    }).catch(() => {
      if (active) status.current.textContent = "No se pudo cargar el mapa. Revisá la conexión y volvé a abrir el formulario.";
    });
    return () => {
      active = false;
      controls.current?.remove();
      controls.current = null;
      element.remove();
    };
  }, [latitude, longitude, onChange]);

  useEffect(() => {
    if (!point) return;
    const request = new AbortController();
    readPublicationData("/api/public/zones/resolve?" + new URLSearchParams(point), request.signal)
      .then(data => {
        if (request.signal.aborted) return;
        setResult(data);
        const zone = data.exact && data.zones.length === 1 ? data.zones[0].id : null;
        setPlace(zone ?? (data.areaId ? "area:" + data.areaId : ""));
        if (!data.exact || data.zones.length === 1) {
          onChange({ ...point, zoneId: data.exact ? data.zones[0].id : null });
        }
      }).catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [point, attempt, onChange]);

  const single = result?.exact && result.zones.length === 1;
  return <div className="sighting-location">
    <label htmlFor="sighting-zone">Lugar del avistamiento</label>
    {ready && <ZonePicker id="sighting-zone" selectedId={place} mapSearch onSelect={(id, entry) => {
      setPlace(id);
      if (!entry) return;
      controls.current.goTo(entry);
      setPoint(null);
      setResult(null);
      setFailed(false);
      onChange(null);
    }} />}
    <small>Tocá donde la viste o mové el mapa y marcá el centro.</small>
    <div ref={host} />
    <button type="button" className="btn btn-outline" disabled={!ready}
      onClick={() => controls.current.markCenter()}>Marcar el centro del mapa</button>
    <small ref={status} role="status" />
    <div role="status">{failed ? <>No se pudo identificar la zona. <button type="button" onClick={() => {
      setFailed(false); setAttempt(value => value + 1);
    }}>Reintentar</button></> : point && (!result ? "Identificando la zona…" : single
      ? "Barrio del punto marcado: " + result.zones[0].name
      : result.area || "Punto marcado fuera de las zonas identificadas.")}</div>
    {result && !single && result.zones.length > 0 && <label>Barrio o localidad
      <select name="sighting-locality" required={result.exact} defaultValue="" onChange={event => {
        setPlace(event.target.value || (result.areaId ? "area:" + result.areaId : ""));
        onChange({ ...point, zoneId: event.target.value || null });
      }}>
        <option value="">{result.exact ? "Elegí el barrio" : "No sé la localidad"}</option>
        {result.zones.map(zone => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
      </select>
    </label>}
  </div>;
}
