import { useEffect, useId, useRef, useState } from "react";
import { listZones } from "../zones/api.js";
import "./zone-picker.css";

const label = zone => zone.name + ", " + zone.jurisdiction;
const normalize = value => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/\bnunies\b/g, "nunez").replace(/[^a-z0-9]+/g, " ").trim();

export default function ZonePicker({ id, selectedId = "", initialText = "", required = false, onSelect }) {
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
    listZones(controller.signal)
      .then(data => { setZones(data); setState("ready"); })
      .catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    setQuery(null);
    setActive(-1);
  }, [selectedId]);

  const selected = zones.find(zone => zone.id === selectedId);
  const value = query ?? (selected ? label(selected) : initialText);
  const words = normalize(query ?? (selected ? "" : initialText)).split(" ").filter(Boolean);
  const matches = zones.filter(zone => {
    const searchable = normalize(label(zone) + (zone.jurisdiction === "CABA" ? " Ciudad Autónoma de Buenos Aires" : ""));
    return words.every(word => searchable.includes(word));
  });
  const validId = query === null && selected ? selectedId : "";
  const expanded = open && state === "ready" && matches.length > 0;

  useEffect(() => {
    const needsChoice = !validId && (required || value.trim() || selectedId);
    input.current.setCustomValidity(needsChoice ? "Elegí un barrio o localidad de la lista." : "");
  }, [required, validId, value, selectedId]);

  function choose(zone) {
    setQuery(null);
    setOpen(false);
    setActive(-1);
    onSelect(zone.id, input.current.form);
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
    <input type="hidden" name="zoneId" value={validId} />
    <input ref={input} id={id} type="search" role="combobox" autoComplete="off"
      aria-autocomplete="list" aria-expanded={expanded} aria-controls={listId}
      aria-activedescendant={expanded && active >= 0 ? listId + "-" + active : undefined}
      aria-describedby={required ? "error-zona" : undefined} required={required}
      placeholder="Ej. Núñez u Olivos" value={value}
      onFocus={() => setOpen(true)} onBlur={() => { setOpen(false); setActive(-1); }} onKeyDown={handleKey}
      onChange={event => {
        const text = event.target.value;
        setQuery(text || (required ? "" : null)); setActive(-1); setOpen(true);
        if (!text && selectedId) onSelect("", input.current.form);
      }} />
    {!required && (value || selectedId) && <button className="zone-clear" type="button" aria-label="Borrar filtro de zona"
      onClick={() => {
        input.current.focus();
        setQuery(null);
        setActive(-1);
        setOpen(false);
        onSelect("", input.current.form);
      }}>×</button>}
    <ul id={listId} role="listbox" aria-label="Zonas disponibles" hidden={!expanded}>
      {expanded && matches.map((zone, i) => <li key={zone.id} id={listId + "-" + i} role="option"
        aria-selected={i === active} onMouseDown={event => event.preventDefault()}
        onClick={() => choose(zone)}>
        <strong>{zone.name}</strong><small>{zone.jurisdiction}</small>
      </li>)}
    </ul>
    {state === "error" && <div role="status">No se pudieron cargar las zonas. <button type="button"
      onClick={() => retry(attempt + 1)}>Reintentar</button></div>}
    {open && state === "loading" && <small role="status">Cargando zonas…</small>}
    {open && state === "ready" && !matches.length && <small role="status">Sin coincidencias. Probá con otro barrio o localidad.</small>}
  </div>;
}
