import { useEffect, useRef, useState } from "react";
import { usuarioActual } from "../auth/session.js";
import { listBranch, listTerritories } from "./api.js";
import { matchesPlace } from "./search.js";
import { catalogUrl, levels, placePath } from "./territories.js";
import TerritoryEditor from "./TerritoryEditor.jsx";
import "./admin.css";

export default function ZoneCatalog() {
  const [branch, setBranch] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [global, setGlobal] = useState(false);
  const [all, setAll] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const pending = useRef(null);
  const params = new URLSearchParams(location.search);
  const parentId = params.get("dentro") || null;

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    listBranch(parentId, controller.signal).then(setBranch).catch(err => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [parentId, attempt]);

  async function loadAll() {
    if (all) return all;
    pending.current ??= listTerritories().then(items => {
      setAll(items);
      return items;
    }).finally(() => { pending.current = null; });
    return pending.current;
  }

  function saved(item) {
    const replace = items => [...items.filter(p => p.id !== item.id), item];
    setBranch(current => ({ ...current, children: replace(current.children).filter(p => p.parentId === parentId) }));
    setAll(current => current && replace(current));
    setMessage((editing.id ? "Cambios guardados" : "Lugar agregado") + " · " + item.name);
    setEditing(null);
  }

  if (error) return <p role="alert">{error} <a href={catalogUrl()}>Volver a países</a> {usuarioActual()
    ? <button className="zone-edit" onClick={() => setAttempt(attempt + 1)}>Reintentar</button>
    : <a href={"login.html?volver=" + encodeURIComponent("zonas.html" + location.search)}>Iniciar sesión</a>}</p>;
  if (!branch) return <p role="status">Cargando lugares…</p>;

  const { path, children } = branch;
  const parent = path.at(-1);
  const next = parent ? levels[parent.kind].next : "COUNTRY";
  const directLocalities = ["DISTRICT", "PROVINCE"].includes(parent?.kind);
  const selected = params.get("nivel");
  const onlyLocalities = children.length > 0 && children.every(item => item.kind === "LOCALITY");
  const kind = directLocalities && (selected === "LOCALITY" || (selected !== next && onlyLocalities)) ? "LOCALITY" : next;
  const level = levels[kind];
  const places = all || [...path, ...children];
  const byId = new Map(places.map(item => [item.id, item]));
  const visible = (global ? all || [] : children.filter(item => item.kind === kind))
    .filter(item => global ? query.trim() && matchesPlace(placePath(item, byId), query) : matchesPlace(item.name, query))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  return <>
    {parent && <nav className="territory-path" aria-label="Ubicación en el catálogo">
      <a href={catalogUrl()}>Países</a>
      {path.map(item => <span key={item.id}><span aria-hidden="true"> › </span>
        {item.id === parentId ? <strong aria-current="page">{item.name}</strong> :
          <a href={catalogUrl(item.id)} title={levels[item.kind].singular}>{item.name}</a>}</span>)}
    </nav>}
    <header className="zone-group-heading">
      <div>{parent && <small>{levels[parent.kind].singular}</small>}<h1>{parent?.name || "Países"}</h1></div>
      <button className="btn" onClick={() => { setMessage(""); setEditing({ kind, parentId }); }}>{level.add}</button>
    </header>
    {parent && <h2 className="branch-level">{level.title}</h2>}
    {directLocalities && <a className="scope-link" href={catalogUrl(parentId, kind === "LOCALITY" ? next : "LOCALITY")}>
      Ver {levels[kind === "LOCALITY" ? next : "LOCALITY"].title.toLowerCase()} de {parent.name}
    </a>}
    <div className="branch-search"><label className="form-group catalog-search">
      {global ? "Buscar en todo el catálogo" : "Buscar en este nivel"}
      <input type="search" value={query} placeholder="Escribí parte del nombre" onChange={e => setQuery(e.target.value)} />
    </label>
    <button type="button" className="zone-edit" onClick={async () => {
      setQuery(""); setGlobal(!global); setMessage("");
      if (!global) {
        try { await loadAll(); } catch (err) { setGlobal(false); setMessage(err.message); }
      }
    }}>{global ? "Volver a este nivel" : "Buscar en todo el catálogo"}</button></div>
    <p role="status" className="zone-feedback">{message}</p>
    {visible.length ? <ul className="territory-list">{visible.map(item => <li key={item.id}>
      <div>{levels[item.kind].next ? <a href={catalogUrl(item.id)}>{item.name}<span aria-hidden="true"> ›</span></a> : <strong>{item.name}</strong>}
        {global && <small>{levels[item.kind].singular} · {byId.has(item.parentId) ? placePath(byId.get(item.parentId), byId) : item.legacyJurisdiction}</small>}
      </div>
      <button type="button" className="zone-edit" aria-label={`Editar ${item.name}`}
        onClick={() => { setMessage(""); setEditing(item); }}>Editar</button>
    </li>)}</ul> : <p className="zone-empty">{global && !all ? "Cargando catálogo…" : query.trim() ? "No encontramos lugares con ese nombre." :
      global ? "Escribí un nombre para buscar en el catálogo." : "Todavía no hay lugares cargados en este nivel."}</p>}
    {editing && <TerritoryEditor place={editing} byId={byId} places={places} loadAll={loadAll}
      onSaved={saved} onCancel={() => setEditing(null)} />}
  </>;
}
