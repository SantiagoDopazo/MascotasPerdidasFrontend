import { useEffect, useState } from "react";
import { authenticated } from "../auth/session.js";
import "./reports.css";

const endpoint = "/api/moderation/reports";
const date = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

export default function ReportInbox() {
  const [reports, setReports] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    authenticated(endpoint, { signal: controller.signal }, { 403: "Necesitás permisos de administración." })
      .then(rows => { if (!controller.signal.aborted) setReports(rows); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [attempt]);

  async function resolve(report, action) {
    setBusy(report.id);
    setError("");
    setNotice("");
    try {
      await authenticated(endpoint + "/" + report.id + "/" + action, { method: "POST" });
      setNotice(action === "dismiss" ? "Reporte descartado." : "Publicación retirada del listado.");
    } catch (err) {
      if (![404, 409].includes(err.status)) { setError(err.message); return; }
      setNotice("Este reporte ya no está pendiente.");
    } finally { setBusy(null); }
    setConfirmId(null);
    setReports(rows => rows.filter(row => row.id !== report.id));
  }

  const groups = new Map();
  for (const report of reports || []) {
    if (!groups.has(report.publicationId)) groups.set(report.publicationId, []);
    groups.get(report.publicationId).push(report);
  }

  return <>
    <h1>Reportes pendientes</h1>
    <p role="status">{notice || (!reports && !error ? "Cargando reportes…" : "")}</p>
    {error && <div role="alert"><p>{error}</p>{!reports && <button className="btn btn-outline"
      onClick={() => { setError(""); setAttempt(attempt + 1); }}>Reintentar</button>}</div>}
    {reports?.length === 0 && <p>No hay reportes pendientes.</p>}
    {Array.from(groups, ([id, rows]) => <section className="report-group" key={id}>
      <h2>{rows[0].publicationTitle}</h2>
      <a href={"detalle.html?id=" + id}>Ver publicación</a>
      {rows.map(report => <article className="report-row" key={report.id}>
        <h3>{report.reason}</h3>
        {report.details && <p>{report.details}</p>}
        <small>{report.reporterEmail} · <time dateTime={report.createdAt}>{date.format(new Date(report.createdAt))}</time></small>
        {confirmId === report.id && <p>¿Retirar «{report.publicationTitle}» de la vista pública? La búsqueda conservará su etapa.</p>}
        <div className="report-actions">
          {confirmId === report.id ? <>
            <button className="btn btn-danger" disabled={busy !== null} onClick={() => resolve(report, "reviewed")}>Confirmar retiro</button>
            <button className="btn btn-outline" disabled={busy !== null} onClick={() => setConfirmId(null)}>Cancelar</button>
          </> : <>
            <button className="btn btn-outline" disabled={busy !== null} onClick={() => resolve(report, "dismiss")}>Descartar reporte</button>
            <button className="btn btn-danger-outline" disabled={busy !== null} onClick={() => setConfirmId(report.id)}>Retirar publicación</button>
          </>}
        </div>
      </article>)}
    </section>)}
  </>;
}
