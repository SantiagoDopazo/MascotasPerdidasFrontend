import { useEffect, useRef, useState } from "react";
import { ZoneGroup, zoneCount } from "./groups.jsx";
import { filterZones } from "./search.js";
import { listZones, saveZone } from "./api.js";
import "./admin.css";

function ZoneEditor({ zone, jurisdictions, onCancel, onSaved }) {
  const dialog = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      const saved = await saveZone(zone.id, {
        name: data.get("name").trim(),
        jurisdiction: data.get("jurisdiction").trim(),
      });
      onSaved(saved);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return <dialog ref={dialog} className="zone-editor" aria-labelledby="zone-editor-title"
    onCancel={event => { event.preventDefault(); if (!saving) onCancel(); }}>
    <form onSubmit={submit}>
      <h2 id="zone-editor-title">{zone.id ? "Editar zona" : "Agregar zona"}</h2>
      <label className="form-group">Nombre
        <input autoFocus name="name" required maxLength={100} defaultValue={zone.name} />
      </label>
      <label className="form-group">Jurisdicción
        <input name="jurisdiction" list="known-jurisdictions" aria-describedby="jurisdiction-help" required maxLength={120} defaultValue={zone.jurisdiction} />
      </label>
      <small id="jurisdiction-help">Elegí una jurisdicción existente o escribí una nueva.</small>
      <datalist id="known-jurisdictions">{jurisdictions.map(name => <option key={name} value={name} />)}</datalist>
      {error && <p role="alert" className="zone-error">{error}</p>}
      <div className="zone-actions">
        <button type="button" className="btn btn-outline" disabled={saving} onClick={onCancel}>Cancelar</button>
        <button className="btn" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button>
      </div>
    </form>
  </dialog>;
}

export default function ZoneCatalog() {
  const [zones, setZones] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(new Set());
  const [savedId, setSavedId] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoadError(false);
    listZones(controller.signal).then(setZones).catch(() => {
      if (!controller.signal.aborted) setLoadError(true);
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (savedId) document.getElementById("edit-zone-" + savedId)?.focus();
  }, [savedId]);

  function saved(zone) {
    setExpanded(current => new Set(current).add(zone.jurisdiction));
    if (!filterZones([zone], query).length) setQuery("");
    setSavedId(zone.id);
    setZones(current => [...current.filter(item => item.id !== zone.id), zone]);
    setMessage((editing.id ? "Zona actualizada" : "Zona agregada") + ": " + zone.name + ", " + zone.jurisdiction + ".");
    setEditing(null);
  }

  function edit(zone) {
    setSavedId(null);
    setMessage("");
    setEditing(zone);
  }

  const catalog = zones ?? [];
  const matching = filterZones(catalog, query);
  const groups = new Map();
  for (const zone of [...matching].sort((a, b) =>
    a.jurisdiction.localeCompare(b.jurisdiction, "es") || a.name.localeCompare(b.name, "es"))) {
    if (!groups.has(zone.jurisdiction)) groups.set(zone.jurisdiction, []);
    groups.get(zone.jurisdiction).push(zone);
  }
  const searching = Boolean(query.trim());
  function toggle(jurisdiction) {
    setExpanded(current => {
      const next = new Set(current);
      if (next.has(jurisdiction)) next.delete(jurisdiction);
      else next.add(jurisdiction);
      return next;
    });
  }

  return <>
    <header className="zone-heading">
      <h1>Zonas</h1>
      <button type="button" className="btn" disabled={!zones} onClick={() => edit({})}>Agregar zona</button>
    </header>
    <p role="status" className="zone-feedback">{message}</p>
    {loadError ? <p role="alert">No se pudieron cargar las zonas. <button type="button" className="btn btn-outline"
      onClick={() => setAttempt(attempt + 1)}>Reintentar</button></p>
      : !zones ? <p role="status">Cargando zonas…</p>
      : zones.length === 0 ? <p>Todavía no hay zonas cargadas.</p> : <>
        <div className="catalog-search form-group">
          <label htmlFor="search-zones">Buscar zona o jurisdicción</label>
          <input id="search-zones" type="search" placeholder="Ej. Núñez o Vicente López"
            value={query} onChange={event => setQuery(event.target.value)} />
        </div>
        <div className="zone-group-heading">
          <h2>Jurisdicciones</h2>
          <p role="status">{zoneCount(matching.length)} en {groups.size} {groups.size === 1 ? "jurisdicción" : "jurisdicciones"}</p>
        </div>
        {groups.size ? <div className="zone-groups">{Array.from(groups, ([jurisdiction, items]) =>
          <ZoneGroup key={jurisdiction} jurisdiction={jurisdiction} zones={items} searching={searching}
            expanded={expanded.has(jurisdiction)} onToggle={() => toggle(jurisdiction)} onEdit={edit} />
        )}</div> : <div className="zone-empty"><p>No encontramos zonas para esa búsqueda.</p>
          <button className="zone-edit" type="button" onClick={() => {
            setQuery(""); document.getElementById("search-zones").focus();
          }}>Limpiar búsqueda</button>
        </div>}
      </>}
    {editing && <ZoneEditor zone={editing} jurisdictions={[...new Set(catalog.map(zone => zone.jurisdiction))].sort((a, b) => a.localeCompare(b, "es"))}
      onCancel={() => setEditing(null)} onSaved={saved} />}
  </>;
}

