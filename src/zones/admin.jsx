import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { requerirSesion } from "../shared/ui.js";
import { listZones, saveZone } from "./api.js";
import "./admin.css";

function ZoneEditor({ zone, onCancel, onSaved }) {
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
        <input name="jurisdiction" required maxLength={120} defaultValue={zone.jurisdiction} />
      </label>
      {error && <p role="alert" className="zone-error">{error}</p>}
      <div className="zone-actions">
        <button type="button" className="btn btn-outline" disabled={saving} onClick={onCancel}>Cancelar</button>
        <button className="btn" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button>
      </div>
    </form>
  </dialog>;
}

function ZoneCatalog() {
  const [zones, setZones] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoadError(false);
    listZones(controller.signal).then(setZones).catch(() => {
      if (!controller.signal.aborted) setLoadError(true);
    });
    return () => controller.abort();
  }, [attempt]);

  function saved(zone) {
    setZones(current => [...current.filter(item => item.id !== zone.id), zone]);
    setMessage((editing.id ? "Zona actualizada" : "Zona agregada") + ": " + zone.name + ", " + zone.jurisdiction + ".");
    setEditing(null);
  }

  function edit(zone) {
    setMessage("");
    setEditing(zone);
  }

  return <>
    <header className="zone-heading">
      <h1>Zonas</h1>
      <button type="button" className="btn" disabled={!zones} onClick={() => edit({})}>Agregar zona</button>
    </header>
    <p role="status">{message}</p>
    {loadError ? <p role="alert">No se pudieron cargar las zonas. <button type="button" className="btn btn-outline"
      onClick={() => setAttempt(attempt + 1)}>Reintentar</button></p>
      : !zones ? <p role="status">Cargando zonas…</p>
      : zones.length === 0 ? <p>Todavía no hay zonas cargadas.</p>
      : <ul className="zone-catalog">{[...zones].sort((a, b) =>
        a.name.localeCompare(b.name, "es") || a.jurisdiction.localeCompare(b.jurisdiction, "es")
      ).map(zone => <li key={zone.id}>
        <div><strong>{zone.name}</strong><span>{zone.jurisdiction}</span></div>
        <button className="btn btn-outline" type="button" aria-label={`Editar ${zone.name}, ${zone.jurisdiction}`}
          onClick={() => edit(zone)}>Editar</button>
      </li>)}</ul>}
    {editing && <ZoneEditor zone={editing} onCancel={() => setEditing(null)} onSaved={saved} />}
  </>;
}

const user = requerirSesion();
if (user) {
  createRoot(document.getElementById("zones-app")).render(user.rol === "ADMIN" ? <ZoneCatalog /> : <>
    <h1>Acceso restringido</h1>
    <p>Necesitás permisos de administración para gestionar zonas.</p>
    <a href="publicaciones.html">Volver a Publicaciones</a>
  </>);
}

