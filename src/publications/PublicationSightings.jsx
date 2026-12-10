import { useCallback, useEffect, useRef, useState } from "react";
import { authenticated, usuarioActual } from "../auth/session.js";
import DateField from "./DateField.jsx";
import { localDateKey } from "./DateDialog.jsx";
import LocationField from "./LocationField.jsx";
import TimeField from "./TimeField.jsx";
import { detailUrl, readPublicationData } from "./public-api.js";
import "./sightings.css";

const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" });

function SightingForm({ publication, onSaved, onCancel, onUnavailable }) {
  const [day, setDay] = useState("");
  const [location, setLocation] = useState(null);
  const time = useRef(null);
  const [hour, setHour] = useState("");
  const [timeError, setTimeError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const first = useRef(null);
  const submitting = useRef(false);
  useEffect(() => { first.current?.focus(); }, []);

  const changeLocation = useCallback(value => {
    setLocation(value);
    setError("");
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!day) {
      setError("Elegí la fecha del avistamiento.");
      first.current.focus();
      return;
    }
    const seenAt = new Date(day + "T" + hour);
    if (!Number.isFinite(seenAt.getTime()) || seenAt > new Date()) {
      setTimeError(hour ? "Elegí una fecha y una hora que ya hayan pasado." : "Elegí la hora del avistamiento.");
      time.current.focus();
      return;
    }
    if (!location) {
      setError("Marcá el lugar del avistamiento y confirmá la zona si el mapa te lo pide.");
      form.querySelector(".location-field button.btn")?.focus();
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
      await authenticated("/api/user/publications/" + publication.id + "/sightings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seenAt: seenAt.toISOString(), ...location,
          landmark: data.get("landmark").trim(), details: data.get("details").trim() })
      }, { 400: "Revisá la fecha, la zona y los datos del avistamiento.",
        422: "Revisá el barrio del punto marcado.",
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
      <div className="sighting-datetime">
        <div className="form-group"><label id="sighting-date-label" htmlFor="sighting-date">Fecha del avistamiento</label>
          <DateField id="sighting-date" title="Elegí la fecha del avistamiento" max={localDateKey(new Date())}
            buttonRef={first} onSelect={value => {
              setDay(value); setError(""); setTimeError("");
            }} /></div>
        <div className="form-group"><label id="sighting-time-label" htmlFor="sighting-time">Hora aproximada</label>
          <TimeField id="sighting-time" value={hour} buttonRef={time} error={timeError} onSelect={value => {
            setHour(value); setTimeError("");
          }} />
          {timeError && <small className="form-error" id="sighting-time-error" role="alert">{timeError}</small>}</div>
      </div>
      <LocationField prefix="sighting-" title="Marcá el lugar del avistamiento en el mapa" latitude={publication.latitude} longitude={publication.longitude} onChange={changeLocation} />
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

export default function PublicationSightings({ publication, loginUrl, startOpen, targetId }) {
  const id = publication.id;
  const member = usuarioActual();
  const [open, setOpen] = useState(Boolean(startOpen && member));
  const [query, setQuery] = useState({ page: 0, attempt: 0, target: /^[1-9]\d*$/.test(targetId) ? targetId : null });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [notice, setNotice] = useState("");
  const trigger = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = query.target ? { containingId: query.target } : { page: query.page };
    readPublicationData(detailUrl(id) + "/sightings?" + new URLSearchParams(params), controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult(data); })
      .catch(err => {
        if (controller.signal.aborted) return;
        if (err.status === 404) setUnavailable(true);
        else setError("No se pudieron cargar los avistamientos.");
      });
    return () => controller.abort();
  }, [id, query]);

  const targetRow = useRef(null);
  useEffect(() => {
    if (result && query.target && targetRow.current) {
      targetRow.current.focus({ preventScroll: true });
      targetRow.current.scrollIntoView({ block: "center" });
    }
  }, [result, query.target]);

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
      {open && <SightingForm publication={publication} onCancel={close} onUnavailable={() => setUnavailable(true)} onSaved={() => {
        close(); setNotice("Avistamiento publicado."); load(0);
      }} />}
      <p role="status">{notice}</p>
      {error ? <p role="alert">{error} <button type="button" className="btn btn-outline" onClick={() => { setError(""); setQuery(q => ({ ...q, attempt: q.attempt + 1 })); }}>Reintentar</button></p>
        : !result ? <p role="status">Cargando avistamientos…</p> : <>
          {result.content.length ? <ol className="sighting-list">{result.content.map(item => <li key={item.id} tabIndex={String(item.id) === query.target ? -1 : undefined}
            ref={String(item.id) === query.target ? targetRow : null}>
            <time dateTime={item.seenAt}>{dateFormat.format(new Date(item.seenAt))}</time>
            <strong>{item.landmark} · {item.zone}</strong>
            {Number.isFinite(item.latitude) && Number.isFinite(item.longitude) &&
              <a href={"https://www.google.com/maps/search/?" + new URLSearchParams({
                api: "1", query: item.latitude + "," + item.longitude
              })} target="_blank" rel="noopener noreferrer">Ver lugar del avistamiento en el mapa</a>}
            <p>{item.details}</p><small>Lo vio {item.username}</small>
          </li>)}</ol> : <p>Todavía no hay avistamientos.</p>}
          {result.totalPages > 1 && <nav className="sighting-actions" aria-label="Páginas de avistamientos">
            <button className="btn btn-outline" disabled={!result.number} onClick={() => load(result.number - 1)}>Anteriores</button>
            <span>{result.number + 1} de {result.totalPages}</span>
            <button className="btn btn-outline" disabled={result.number + 1 >= result.totalPages} onClick={() => load(result.number + 1)}>Siguientes</button>
          </nav>}
        </>}
    </>}
  </section>;
}
