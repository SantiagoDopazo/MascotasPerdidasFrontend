import { useEffect, useRef, useState } from "react";
import { levels, placePath } from "./territories.js";
import { matchesPlace } from "./search.js";
import { saveTerritory } from "./api.js";

export default function TerritoryEditor({ place, byId, places, loadAll, onCancel, onSaved }) {
  const dialog = useRef(null);
  const [name, setName] = useState(place.name || "");
  const [parentId, setParentId] = useState(place.parentId || "");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [moving, setMoving] = useState(Boolean(place.id && place.kind !== "COUNTRY" && !place.parentId));
  const parent = byId.get(place.parentId);
  const level = levels[place.kind];
  const candidates = moving ? places.filter(item => level.parents.includes(item.kind) && matchesPlace(placePath(item, byId), query)) : [];
  const similar = name.trim().length >= 2 ? places.filter(item =>
    item.id !== place.id && item.kind === place.kind && (item.parentId || "") === parentId &&
    matchesPlace(item.name, name)).slice(0, 4) : [];

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      const field = event.currentTarget.elements.namedItem("name");
      field.setCustomValidity("Ingresá el nombre del lugar.");
      field.reportValidity();
      return;
    }
    setSaving(true);
    setError("");
    try {
      onSaved(await saveTerritory(place.id, { kind: place.kind, name: trimmedName, parentId: parentId || null }));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return <dialog ref={dialog} className="zone-editor" aria-labelledby="editor-title"
    onCancel={event => { event.preventDefault(); if (!saving) onCancel(); }}>
    <form onSubmit={submit}>
      <h2 id="editor-title">{place.id ? "Editar " + level.singular.toLowerCase() : level.add}</h2>
      {parent && <p className="editor-location">{placePath(parent, byId)}</p>}
      {place.id && parent && !moving && <button type="button" disabled={saving} className="zone-edit" onClick={async () => {
        setError("");
        try { await loadAll(); setMoving(true); } catch (err) { setError(err.message); }
      }}>Cambiar ubicación</button>}
      {moving && <fieldset className="place-parent" disabled={saving}>
        <legend>Ubicación superior</legend>
        <label className="form-group">Buscar entre los lugares cargados
          <input type="search" value={query} placeholder="Escribí parte del nombre" onChange={e => {
            setQuery(e.target.value); setParentId("");
          }} />
        </label>
        <label className="form-group">Lugar al que pertenece
          <select required value={parentId} onChange={e => setParentId(e.target.value)}>
            <option value="">{candidates.length ? "Elegí un lugar" : "Sin coincidencias"}</option>
            {candidates.map(item => <option key={item.id} value={item.id}>
              {placePath(item, byId)} · {levels[item.kind].singular}
            </option>)}
          </select>
        </label>
      </fieldset>}
      <label className="form-group">Nombre
        <input autoFocus name="name" required maxLength={100} readOnly={saving} value={name} onChange={e => {
          e.target.setCustomValidity(""); setName(e.target.value); setError("");
        }} />
      </label>
      {similar.length > 0 && <small role="status">Ya figuran nombres parecidos: {similar.map(item => item.name).join(", ")}.</small>}
      {error && <p role="alert" className="zone-error">{error}</p>}
      <div className="zone-actions">
        <button type="button" className="btn btn-outline" disabled={saving} onClick={onCancel}>Cancelar</button>
        <button className="btn" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button>
      </div>
    </form>
  </dialog>;
}
