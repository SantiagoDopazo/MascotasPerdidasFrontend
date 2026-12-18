import { useEffect, useId, useRef, useState } from "react";
import { listPlaces, listZones } from "../zones/api.js";
import { filterZones } from "../zones/search.js";
import "./zone-picker.css";

const label = zone => zone.name + ", " + zone.jurisdiction;
const optionId = place => place.kind === "AREA" ? "area:" + place.id : place.id;
export default function ZonePicker({ id, selectedId = "", initialText = "", mapSearch = false,
  zonesOnly = false, required = false, onSelect, describedBy }) {
  const listId = useId();
  const input = useRef(null);
  const [zones, setZones] = useState([]);
  const [attempt, retry] = useState(0);
  const [state, setState] = useState("loading");
  const [query, setQuery] = useState(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    const load = zonesOnly ? listZones : listPlaces;
    load(controller.signal)
      .then(data => { setZones(data.filter(place => !mapSearch || place.latitude != null)); setState("ready"); })
      .catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [attempt, mapSearch, zonesOnly]);

  useEffect(() => {
    setQuery(null);
    setActive(-1);
  }, [selectedId]);

  const selected = zones.find(zone => optionId(zone) === selectedId);
  const value = query ?? (selected ? label(selected) : initialText);
  const matches = filterZones(zones, query ?? (selected ? "" : initialText));
  const validId = query === null && selected ? selectedId : "";
  const expanded = open && state === "ready" && matches.length > 0;

  useEffect(() => {
    const needsChoice = !mapSearch && !validId && (required || value.trim() || selectedId);
    input.current.setCustomValidity(needsChoice ? "Elegí un lugar de la lista." : "");
  }, [validId, value, selectedId, mapSearch, required]);

  function choose(zone) {
    setQuery(null);
    setOpen(false);
    setActive(-1);
    onSelect(optionId(zone), zone);
  }

  function handleKey(event) {
    if (event.key === "Escape") { setOpen(false); return; }
    if (event.key === "Enter" && expanded && active >= 0) {
      event.preventDefault();
      choose(matches[active]);
    } else if (matches.length && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const index = event.key === "ArrowDown" ? Math.min(active + 1, matches.length - 1) : Math.max(active - 1, 0);
      setOpen(true);
      setActive(index);
      requestAnimationFrame(() => document.getElementById(listId + "-" + index)?.scrollIntoView({ block: "nearest" }));
    }
  }

  return <div className="zone-picker">
    {zonesOnly && <input type="hidden" name="zoneId" value={validId} />}
    <input ref={input} id={id} type="search" role="combobox" autoComplete="off"
      aria-autocomplete="list" aria-expanded={expanded} aria-controls={listId}
      aria-activedescendant={expanded && active >= 0 ? listId + "-" + active : undefined}
      aria-describedby={describedBy} required={required}
      placeholder="Ej. Núñez u Olivos" value={value}
      onFocus={() => setOpen(true)} onBlur={() => {
        setOpen(false);
        setActive(-1);
        if (mapSearch) setQuery(null);
      }} onKeyDown={handleKey}
      onChange={event => {
        const text = event.target.value;
        setQuery(text || null); setActive(-1); setOpen(true);
        if (!text && selectedId) onSelect("");
      }} />
    {!required && (value || selectedId) && <button className="zone-clear" type="button" aria-label={mapSearch ? "Borrar búsqueda del mapa" : "Borrar filtro de zona"}
      onClick={() => {
        input.current.focus();
        setQuery(null);
        setActive(-1);
        setOpen(false);
        onSelect("");
      }}>×</button>}
    <ul id={listId} role="listbox" aria-label="Zonas disponibles" hidden={!expanded}>
      {expanded && matches.map((zone, i) => <li key={optionId(zone)} id={listId + "-" + i} role="option"
        aria-selected={i === active} onMouseDown={event => event.preventDefault()}
        onClick={() => choose(zone)}>
        <strong>{zone.name}</strong><small>{zone.jurisdiction}</small>
      </li>)}
    </ul>
    {state === "error" && <div role="status">No se pudieron cargar las zonas. <button type="button" className="btn btn-sm btn-outline"
      onClick={() => retry(attempt + 1)}>Reintentar</button></div>}
    {open && state === "loading" && <small role="status">Cargando zonas…</small>}
    {open && state === "ready" && !matches.length && <small role="status">Sin coincidencias. Probá con otro lugar.</small>}
  </div>;
}

