import { useEffect, useState } from "react";
import { authenticated } from "../auth/session.js";
import { speciesNames } from "../publications/presentation.js";

const date = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

function ReportReview({ group, onResolve }) {
  const [preview, setPreview] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setPreview(null);
    setLoadError(null);
    setConfirmId(null);
    setActionError(null);
    authenticated("/api/moderation/publications/" + group.publicationId, { signal: controller.signal },
      { 404: "Ya no quedan reportes pendientes para este aviso." })
      .then(data => { if (!controller.signal.aborted) setPreview(data); })
      .catch(err => { if (!controller.signal.aborted) setLoadError(err); });
    return () => controller.abort();
  }, [group, attempt]);

  async function resolve(id, action) {
    setBusy(true);
    setActionError(null);
    let message;
    try {
      await authenticated("/api/moderation/reports/" + id + "/" + action, { method: "POST" });
      if (action === "dismiss") message = "Reporte descartado.";
      else message = preview.visible ? "Publicación retirada del listado." : "Reporte aceptado.";
    } catch (err) {
      if (![404, 409].includes(err.status)) {
        setActionError({ id, message: err.message });
        return;
      }
      message = "Este reporte ya no está pendiente.";
    } finally { setBusy(false); }
    setConfirmId(null);
    setPreview(null);
    onResolve(message);
  }

  return <div className="report-review">
    {loadError && <div role="alert">{loadError.message} {loadError.status === 404
      ? <button className="btn btn-outline" onClick={() => onResolve(loadError.message)}>Actualizar bandeja</button>
      : <button className="btn btn-outline" onClick={() => setAttempt(value => value + 1)}>Reintentar</button>}</div>}
    {!preview ? !loadError && <p role="status">Cargando vista previa…</p> : <>
      <section className="report-preview" aria-label="Vista previa de la publicación">
        {preview.coverUrl && preview.visible && <img src={preview.coverUrl} alt={"Foto de " + group.title} />}
        <div><h3>Vista previa del aviso</h3>
          <p>{speciesNames[preview.species]} · {preview.type === "LOST" ? "Perdido" : "Encontrado"} · {preview.zone}</p>
          <p>{preview.description}</p>
          <small>Publicado por {preview.author}{!preview.visible && " · Fuera del listado público"}</small>
        </div>
      </section>
      {preview.reports.map(report => <article className="report-row" key={report.id}>
        <h3>{report.category === "OTHER" ? "Otro · " : ""}{report.reason}</h3>
        {report.details && <p>{report.details}</p>}
        <small>{report.reporterEmail} · <time dateTime={report.createdAt}>{date.format(new Date(report.createdAt))}</time></small>
        {actionError?.id === report.id && <p role="alert">{actionError.message}</p>}
        {confirmId === report.id && <p>{preview.visible
          ? "¿Retirar «" + group.title + "» del listado público? La búsqueda conservará su etapa."
          : "El aviso ya está fuera del listado público. ¿Aceptar este reporte?"}</p>}
        <div className="report-actions">
          {confirmId === report.id ? <>
            <button className="btn btn-danger" disabled={busy} onClick={() => resolve(report.id, "reviewed")}>
              {preview.visible ? "Confirmar retiro" : "Confirmar aceptación"}
            </button>
            <button className="btn btn-outline" disabled={busy} onClick={() => setConfirmId(null)}>Cancelar</button>
          </> : <>
            <button className="btn btn-outline" disabled={busy} onClick={() => resolve(report.id, "dismiss")}>Descartar reporte</button>
            <button className="btn btn-danger-outline" disabled={busy} onClick={() => setConfirmId(report.id)}>
              {preview.visible ? "Retirar publicación" : "Aceptar reporte"}
            </button>
          </>}
        </div>
      </article>)}
    </>}
  </div>;
}

export default function ReportCard({ group, onResolve }) {
  const [open, setOpen] = useState(false);
  return <section className="report-group">
    <small>Aviso #{group.publicationId} · Último reporte {date.format(new Date(group.lastReportedAt))}</small>
    <div className="report-heading"><h2>{group.title}</h2>
      <span className="report-count">{group.reportCount} {group.reportCount === 1 ? "reporte" : "reportes"}</span>
    </div>
    <button className="btn btn-outline btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? "Ocultar revisión" : "Ver aviso y reportes"}
    </button>
    {open && <ReportReview group={group} onResolve={onResolve} />}
  </section>;
}
