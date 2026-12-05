import { useEffect, useRef, useState } from "react";
import { usuarioActual } from "../auth/session.js";
import { listTerritories } from "./api.js";
import { matchesPlace } from "./search.js";
import { ancestry, catalogUrl, levels, placePath } from "./territories.js";
import TerritoryEditor from "./TerritoryEditor.jsx";
import "./admin.css";

export default function ZoneCatalog() {
  const [places, setPlaces] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const search = useRef(null);
  const params = new URLSearchParams(location.search);
  const selected = params.get("nivel");
  const kind = Object.hasOwn(levels, selected) ? selected : "COUNTRY";
  const parentId = params.get("dentro");
  const level = levels[kind];

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    listTerritories(controller.signal).then(setPlaces).catch(err => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [attempt]);

  const catalog = [...(places || [])].sort((a, b) => a.name.localeCompare(b.name, "es"));
  const byId = new Map(catalog.map(item => [item.id, item]));
  const parent = byId.get(parentId);
  const invalidParent = parentId && !level.parents.includes(parent?.kind);
  const searching = Boolean(query.trim());
  const visible = catalog.filter(item => searching ? matchesPlace(placePath(item, byId), query) :
    item.kind === kind && (!parentId || item.parentId === parentId));

  function saved(item) {
    setPlaces(current => [...current.filter(p => p.id !== item.id), item]);
    setMessage((editing.id ? "Cambios guardados" : "Lugar agregado") + " · " + item.name);
    setEditing(null);
  }

  return <>
    <header className="zone-heading"><h1>Zonas</h1></header>
    <label className="form-group mobile-level">Nivel del catálogo
      <select value={kind} onChange={event => location.assign(catalogUrl(event.target.value))}>
        {Object.entries(levels).map(([key, entry]) => <option key={key} value={key}>{entry.title}</option>)}
      </select>
    </label>
    <nav className="territory-levels" aria-label="Niveles del catálogo">
      {Object.entries(levels).map(([key, entry]) => <a key={key} href={catalogUrl(key)}
        aria-current={kind === key ? "page" : undefined}>{entry.title}</a>)}
    </nav>
    {error ? <p role="alert">{error} {usuarioActual()
      ? <button className="zone-edit" onClick={() => setAttempt(attempt + 1)}>Reintentar</button>
      : <a href={"login.html?volver=" + encodeURIComponent("zonas.html" + location.search)}>Iniciar sesión</a>}</p>
      : !places ? <p role="status">Cargando catálogo…</p>
      : invalidParent ? <p>La ubicación de este enlace no corresponde al nivel elegido. <a href={catalogUrl(kind)}>Ver {level.title.toLowerCase()}</a></p> : <>
        <div className="form-group catalog-search">
          <label htmlFor="search-places">Buscar en todo el catálogo</label>
          <input ref={search} id="search-places" type="search" placeholder="Ej. Vicente López o Núñez"
            value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        {parent && !searching && <nav className="territory-path" aria-label="Ubicación en el catálogo">
          {ancestry(parent, byId).map(item => <a key={item.id} href={catalogUrl(levels[item.kind].next, item.id)}>{item.name}</a>)}
        </nav>}
        <header className="zone-group-heading">
          <h2>{searching ? "Resultados de búsqueda" : level.title}</h2>
          {!searching && <button className="btn" onClick={() => { setMessage(""); setEditing({ kind, parentId }); }}>{level.add}</button>}
        </header>
        {parent && !searching && ["PROVINCE", "DISTRICT"].includes(parent.kind) &&
          <a className="scope-link" href={catalogUrl(kind === "LOCALITY" ? levels[parent.kind].next : "LOCALITY", parent.id)}>
            {kind === "LOCALITY" ? "Ver " + levels[levels[parent.kind].next].title.toLowerCase() : "Ver localidades y barrios directamente vinculados"}
          </a>}
        <p role="status" className="zone-feedback">{message}</p>
        {visible.length ? <ul className="territory-list">{visible.map(item => <li key={item.id}>
          <div>{levels[item.kind].next ? <a href={catalogUrl(levels[item.kind].next, item.id)}>{item.name}</a> : <strong>{item.name}</strong>}
            <small>{[searching && levels[item.kind].singular, byId.has(item.parentId) ?
              placePath(byId.get(item.parentId), byId) : item.legacyJurisdiction].filter(Boolean).join(" · ")}</small>
          </div>
          <button type="button" className="zone-edit" aria-label={`Editar ${item.name}`}
            onClick={() => { setMessage(""); setEditing(item); }}>Editar</button>
        </li>)}</ul> : <div className="zone-empty"><p>{searching ? "No encontramos lugares con ese nombre." : "Todavía no hay lugares cargados en este nivel."}</p>
          {searching && <button className="zone-edit" onClick={() => { setQuery(""); search.current.focus(); }}>Limpiar búsqueda</button>}
        </div>}
      </>}
    {editing && <TerritoryEditor place={editing} byId={byId} places={catalog} onSaved={saved} onCancel={() => setEditing(null)} />}
  </>;
}

