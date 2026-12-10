import { useState } from "react";
import { authenticated, usuarioActual } from "../auth/session.js";
import ReasonOptions from "./ReasonOptions.jsx";
import "./reports.css";

export default function ReportPublication({ id }) {
  const [category, setCategory] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [details, setDetails] = useState("");
  const member = usuarioActual();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  if (sent) return <p role="status">Reporte enviado. Quedó pendiente de revisión.</p>;

  async function submit(event) {
    event.preventDefault();
    const reason = category === "OTHER" ? customReason.trim() : null;
    if (category === "OTHER" && !reason) {
      setError("Escribí el motivo del reporte.");
      event.currentTarget.elements.reason.focus();
      return;
    }
    setSending(true);
    setError("");
    try {
      await authenticated("/api/posts/" + id + "/reports", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, reason, details: details.trim() || null })
      }, { 404: "Esta publicación ya no está disponible.", 409: "Ya tenés un reporte pendiente para esta publicación.", 400: "Revisá el motivo y la aclaración." });
      setSent(true);
    } catch (err) { setError(err.message); }
    finally { setSending(false); }
  }

  return <details className="detail-share">
    <summary>Reportar publicación</summary>
    {member ? <form className="report-form" onSubmit={submit}>
      <label className="form-group"><span id="report-reason-label">Motivo</span>
        <select aria-labelledby="report-reason-label" name="category" required value={category} onChange={event => setCategory(event.target.value)}>
          <option value="" disabled>Elegí un motivo</option>
          <ReasonOptions />
        </select>
      </label>
      {category === "OTHER" && <label className="form-group">Describí el motivo
        <input name="reason" required maxLength={100} value={customReason} onChange={event => setCustomReason(event.target.value)} />
        <small>{customReason.length}/100 caracteres</small>
      </label>}
      <label className="form-group">Aclaración (opcional)
        <textarea name="details" rows={3} maxLength={1000} value={details} onChange={event => setDetails(event.target.value)} />
        <small>{details.length}/1000 caracteres</small>
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={sending}>{sending ? "Enviando…" : "Enviar reporte"}</button>
    </form> : <a href={"login.html?volver=" + encodeURIComponent("detalle.html?id=" + id)}>
      Iniciá sesión para enviar un reporte
    </a>}
  </details>;
}
