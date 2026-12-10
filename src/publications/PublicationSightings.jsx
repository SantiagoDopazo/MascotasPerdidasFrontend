import { useEffect, useRef, useState } from "react";
import { authenticated, usuarioActual } from "../auth/session.js";
import ZonePicker from "./ZonePicker.jsx";
import { detailUrl, readPublicationData } from "./public-api.js";
import "./sightings.css";

const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" });

function SightingForm({ id, onSaved, onCancel, onUnavailable }) {
  const [zone, setZone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const first = useRef(null);
  const submitting = useRef(false);
  useEffect(() => { first.current?.focus(); }, []);

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const seenAt = new Date(data.get("seenAt"));
    if (!Number.isFinite(seenAt.getTime()) || seenAt > new Date()) {
      first.current.setCustomValidity("Elegí una fecha y una hora que ya hayan pasado.");
      first.current.reportValidity();
      return;
    }
    for (const name of ["landmark", "details"]) {
      if (!data.get(name).trim()) {
        const field = form.elements.namedItem(name);
        field.setCustomValidity("Completá este campo.");
        field.reportValidity();
        return;
      }
    }
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      await authenticated("/api/user/publications/" + id + "/sightings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seenAt: seenAt.toISOString(), zoneId: data.get("zoneId"),
          landmark: data.get("landmark").trim(), details: data.get("details").trim() })
      }, { 400: "Revisá la fecha, la zona y los datos del avistamiento.",
        409: "Esta publicación ya no recibe avistamientos." });
      onSaved();
    } catch (err) {
      if ([404, 409].includes(err.status)) onUnavailable();
      else setError(err.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const clearError = event => event.target.setCustomValidity("");
  return <form onSubmit={submit} aria-label="Registrar avistamiento">
    <fieldset disabled={busy}>
      <legend>¿Cuándo y dónde la viste?</legend>
      <div className="form-group"><label htmlFor="sighting-date">Fecha y hora aproximada</label>
        <input ref={first} id="sighting-date" type="datetime-local" name="seenAt" required onInput={clearError} /></div>
      <div className="form-group"><label htmlFor="sighting-zone">Barrio o localidad</label>
        <ZonePicker id="sighting-zone" selectedId={zone} zonesOnly required onSelect={setZone} describedBy="sighting-help" /></div>
      <div className="form-group"><label htmlFor="sighting-landmark">Esquina o lugar de referencia</label>
        <input id="sighting-landmark" name="landmark" maxLength={160} required onInput={clearError}
          placeholder="Ej. entrada de la plaza sobre Sarmiento" /></div>
      <div className="form-group"><label htmlFor="sighting-details">¿Qué observaste?</label>
        <textarea id="sighting-details" name="details" rows="3" maxLength={500} required onInput={clearError}
          placeholder="Contá cómo la reconociste o hacia dónde iba." /></div>
      <small id="sighting-help">Los datos del avistamiento serán públicos. Usá lugares de referencia y evitá datos personales.</small>
      <div className="sighting-actions"><button className="btn btn-primary">{busy ? "Publicando…" : "Publicar avistamiento"}</button>
        <button type="button" className="btn btn-outline" onClick={onCancel}>Cancelar</button></div>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </form>;
}

export default function PublicationSightings({ id, loginUrl, startOpen }) {
  const member = usuarioActual();
  const [open, setOpen] = useState(Boolean(startOpen && member));
  const [query, setQuery] = useState({ page: 0, attempt: 0 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [notice, setNotice] = useState("");
  const trigger = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    readPublicationData(detailUrl(id) + "/sightings?page=" + query.page, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult(data); })
      .catch(err => {
        if (controller.signal.aborted) return;
        if (err.status === 404) setUnavailable(true);
        else setError("No se pudieron cargar los avistamientos.");
      });
    return () => controller.abort();
  }, [id, query]);

  function load(page) {
    setResult(null);
    setError("");
    setQuery(q => ({ page, attempt: q.attempt + 1 }));
  }
  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  return <section className="publication-sightings" aria-labelledby="sightings-title">
    <h2 id="sightings-title">Avistamientos</h2>
    {unavailable ? <p role="status">Esta publicación ya no está disponible.</p> : <>
      {!open && (member ? <button ref={trigger} type="button" className="btn btn-primary" onClick={() => {
        setNotice(""); setOpen(true);
      }}>Vi a esta mascota</button> : <div><a className="btn btn-primary" href={loginUrl}>Vi a esta mascota</a>
        <small className="sighting-login">Iniciá sesión para registrar dónde y cuándo la viste.</small></div>)}
      {open && <SightingForm id={id} onCancel={close} onUnavailable={() => setUnavailable(true)} onSaved={() => {
        close(); setNotice("Avistamiento publicado."); load(0);
      }} />}
      <p role="status">{notice}</p>
      {error ? <p role="alert">{error} <button type="button" className="btn btn-outline" onClick={() => load(query.page)}>Reintentar</button></p>
        : !result ? <p role="status">Cargando avistamientos…</p> : <>
          {result.content.length ? <ol className="sighting-list">{result.content.map(item => <li key={item.id}>
            <time dateTime={item.seenAt}>{dateFormat.format(new Date(item.seenAt))}</time>
            <strong>{item.landmark} · {item.zone}</strong><p>{item.details}</p><small>Lo vio {item.username}</small>
          </li>)}</ol> : <p>Todavía no hay avistamientos.</p>}
          {result.totalPages > 1 && <nav className="sighting-actions" aria-label="Páginas de avistamientos">
            <button className="btn btn-outline" disabled={!query.page} onClick={() => load(query.page - 1)}>Anteriores</button>
            <span>{query.page + 1} de {result.totalPages}</span>
            <button className="btn btn-outline" disabled={query.page + 1 >= result.totalPages} onClick={() => load(query.page + 1)}>Siguientes</button>
          </nav>}
        </>}
    </>}
  </section>;
}
