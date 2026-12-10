import { useState } from "react";
import { authenticated, usuarioActual } from "../auth/session.js";
import "./reports.css";

export default function ReportPublication({ id }) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  if (!usuarioActual()) return <a href={"login.html?volver=" + encodeURIComponent("detalle.html?id=" + id)}>
    Iniciá sesión para reportar el aviso
  </a>;
  if (sent) return <p role="status">Reporte enviado. Quedó pendiente de revisión.</p>;

  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const reason = data.get("reason").trim();
    if (!reason) {
      setError("Escribí el motivo del reporte.");
      event.currentTarget.elements.reason.focus();
      return;
    }
    setSending(true);
    setError("");
    try {
      await authenticated("/api/posts/" + id + "/reports", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, details: data.get("details").trim() || null })
      }, { 404: "Esta publicación ya no está disponible.", 400: "Revisá el motivo y la aclaración." });
      setSent(true);
    } catch (err) { setError(err.message); }
    finally { setSending(false); }
  }

  return <div className="report-publication">
    <button className="report-toggle" aria-expanded={open} disabled={sending}
      onClick={() => setOpen(!open)}>Reportar publicación</button>
    {open && <form className="report-form" onSubmit={submit}>
      <label className="form-group">Motivo
        <input name="reason" required maxLength={100} autoFocus />
      </label>
      <label className="form-group">Aclaración (opcional)
        <textarea name="details" rows={3} maxLength={1000} />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={sending}>{sending ? "Enviando…" : "Enviar reporte"}</button>
    </form>}
  </div>;
}
