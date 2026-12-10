import { useEffect, useMemo, useRef, useState } from "react";
import { usuarioActual } from "../auth/session.js";
import { listBranch, listTerritories } from "./api.js";
import { matchesPlace } from "./search.js";
import { ancestry, catalogUrl, levels, placePath } from "./territories.js";
import TerritoryEditor from "./TerritoryEditor.jsx";
import TerritoryList from "./TerritoryList.jsx";
import "./admin.css";

export default function ZoneCatalog() {
  const [branch, setBranch] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [global, setGlobal] = useState(false);
  const [all, setAll] = useState(null);
  const [savedPlaces, setSavedPlaces] = useState(() => new Map());
  const [catalogError, setCatalogError] = useState("");
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const pending = useRef(null);
  const params = new URLSearchParams(location.search);
  const parentId = params.get("dentro") || null;
  // Un guardado confirmado tiene prioridad sobre una lectura que ya estaba en curso.
  const byId = useMemo(() => {
    const items = all ?? (branch ? [...branch.path, ...branch.children] : []);
    const index = new Map(items.map(item => [item.id, item]));
    savedPlaces.forEach(item => index.set(item.id, item));
    return index;
  }, [branch, all, savedPlaces]);
  const places = useMemo(() => [...byId.values()], [byId]);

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

  async function searchCatalog() {
    setCatalogError("");
    try { await loadAll(); }
    catch (err) { setCatalogError(err.message); }
  }

  function changeScope() {
    setGlobal(!global);
    setQuery("");
    setMessage("");
    if (!global) searchCatalog();
  }

  function saved(item) {
    setSavedPlaces(current => new Map(current).set(item.id, item));
    setMessage((editing.id ? "Cambios guardados" : "Lugar agregado") + " · " + item.name);
    setEditing(null);
  }

  if (error) return <p role="alert">{error} <a href={catalogUrl()}>Volver a países</a> {usuarioActual()
    ? <button className="zone-edit" onClick={() => setAttempt(attempt + 1)}>Reintentar</button>
    : <a href={"login.html?volver=" + encodeURIComponent("zonas.html" + location.search)}>Iniciar sesión</a>}</p>;
  if (!branch) return <p role="status">Cargando lugares…</p>;

  const children = places.filter(item => item.parentId === parentId && (parentId || item.kind === "COUNTRY"));
  const path = ancestry(byId.get(parentId), byId);
  const parent = path.at(-1);
  const next = parent ? levels[parent.kind].next : "COUNTRY";
  const directLocalities = ["DISTRICT", "PROVINCE"].includes(parent?.kind);
  const selected = params.get("nivel");
  const onlyLocalities = children.length > 0 && children.every(item => item.kind === "LOCALITY");
  const kind = directLocalities && (selected === "LOCALITY" || (selected !== next && onlyLocalities)) ? "LOCALITY" : next;
  const level = levels[kind];
  const visible = (global ? (all ? places : []) : children.filter(item => item.kind === kind))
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
    <button type="button" className="zone-edit" onClick={changeScope}>{global ? "Volver a este nivel" : "Buscar en todo el catálogo"}</button></div>
    <p role="status" className="zone-feedback">{message}</p>
    {global && !all && catalogError ? <div role="alert">{catalogError} <button type="button" className="zone-edit" onClick={searchCatalog}>Reintentar</button></div>
      : visible.length ? <TerritoryList key={query} items={visible} byId={byId} showPath={global}
          onEdit={item => { setMessage(""); setEditing(item); }} />
      : <p className="zone-empty">{global && !all ? "Cargando catálogo…" : query.trim() ? "No encontramos lugares con ese nombre." :
      global ? "Escribí un nombre para buscar en el catálogo." : "Todavía no hay lugares cargados en este nivel."}</p>}
    {editing && <TerritoryEditor place={editing} byId={byId} places={places} loadAll={loadAll}
      onSaved={saved} onCancel={() => setEditing(null)} />}
  </>;
}
