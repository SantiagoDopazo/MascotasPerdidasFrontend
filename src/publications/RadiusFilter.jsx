import { useEffect, useRef, useState } from "react";
import { initLocationPicker } from "./create/location-picker.js";
import ZonePicker from "./ZonePicker.jsx";

function RadiusPicker({ filters, onApply }) {
  const host = useRef(null);
  const status = useRef(null);
  const [picker, setPicker] = useState(null);
  const [place, setPlace] = useState("");
  const [km, setKm] = useState(filters.radiusKm || "2");
  const [point, setPoint] = useState(filters.radiusKm
    ? { latitude: filters.latitude, longitude: filters.longitude } : null);

  useEffect(() => {
    const center = filters.radiusKm ? { lat: Number(filters.latitude), lng: Number(filters.longitude) } : null;
    return initLocationPicker(host.current, status.current, center, (lat, lng) => {
      setPoint({ latitude: lat.toFixed(6), longitude: lng.toFixed(6) });
    }, setPicker);
  }, [filters.latitude, filters.longitude, filters.radiusKm]);

  return <div className="radius-picker">
    <label htmlFor="radius-place">Centrar el mapa en un barrio o localidad</label>
    <ZonePicker id="radius-place" mapSearch selectedId={place} onSelect={(id, entry) => {
      setPlace(id);
      if (entry && picker) {
        picker.goTo(entry);
        setPoint({ latitude: String(entry.latitude), longitude: String(entry.longitude) });
      }
    }} />
    <p id="radius-help">Tocá el punto donde querés buscar o mové el mapa con las flechas y elegí su centro.</p>
    <div ref={host} data-map-id="radius-map" aria-labelledby="radius-title" aria-describedby="radius-help" />
    <button type="button" className="btn btn-outline" disabled={!picker} onClick={() => picker.markCenter()}>
      Marcar el centro del mapa
    </button>
    <small ref={status} role="status" />
    <label>Distancia<select value={km} onChange={event => setKm(event.target.value)}>
      {[...new Set(["1", "2", "5", "10", km])].map(value => <option key={value} value={value}>{value} km</option>)}
    </select></label>
    {point && <small role="status">Punto elegido: {Number(point.latitude).toFixed(4)}, {Number(point.longitude).toFixed(4)}</small>}
    <button type="button" className="btn" disabled={!point} onClick={() => onApply({ ...point, radiusKm: km, areaId: "", zoneId: "" })}>
      Buscar en este radio
    </button>
  </div>;
}

export default function RadiusFilter({ filters, onApply }) {
  const [open, setOpen] = useState(false);
  return <details onToggle={event => setOpen(event.currentTarget.open)}>
    <summary id="radius-title">Buscar alrededor de un punto{filters.radiusKm && " · " + filters.radiusKm + " km"}</summary>
    {open && <RadiusPicker key={[filters.latitude, filters.longitude, filters.radiusKm].join(",")} filters={filters} onApply={onApply} />}
    {filters.radiusKm && <button className="btn btn-outline" type="button" onClick={() => onApply({
      latitude: "", longitude: "", radiusKm: ""
    })}>Quitar búsqueda por radio</button>}
  </details>;
}
