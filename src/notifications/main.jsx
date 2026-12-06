import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { requerirSesion } from "../shared/ui.js";
import { listNotifications, setReadStatus } from "./api.js";

const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" });

function Inbox() {
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(null);

  useEffect(() => {
    let active = true;
    listNotifications(page).then(data => {
      if (active) setResult(data);
    }).catch(error => {
      if (active && requerirSesion()) setLoadError(error.message);
    });
    return () => { active = false; };
  }, [page, version]);

  function load(next) {
    setResult(null);
    setLoadError("");
    setActionError("");
    setPage(next);
    setVersion(v => v + 1);
  }

  async function change(item) {
    const status = item.readStatus === "UNREAD" ? "READ" : "UNREAD";
    setSaving(item.id);
    setActionError("");
    try {
      await setReadStatus(item.id, status);
      setResult(current => ({ ...current, content: current.content.map(row =>
        row.id === item.id ? { ...row, readStatus: status } : row) }));
      window.dispatchEvent(new Event("notifications-changed"));
    } catch (error) {
      if (requerirSesion()) setActionError(error.message);
    } finally {
      setSaving(null);
    }
  }

  if (loadError) return <div role="alert"><p>{loadError}</p>
    <button className="btn btn-outline" onClick={() => load(page)}>Reintentar</button></div>;
  if (!result) return <p role="status">Cargando notificaciones…</p>;


  return <>
    <button className="btn btn-outline" disabled={saving !== null} onClick={() => { load(0); window.dispatchEvent(new Event("notifications-changed")); }}>Actualizar bandeja</button>
    {!result.totalElements && <p>Todavía no tenés notificaciones.</p>}
    <ul className="inbox-list">{result.content.map(item => {
      const unread = item.readStatus === "UNREAD";
      return <li key={item.id} className={unread ? "is-unread" : ""}>
        <div className="notification-meta"><strong>{unread ? "No leída" : "Leída"}</strong>
          <time dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time></div>
        <p>{item.type === "COMMENT" ? <><strong>{item.actor}</strong> comentó en tu publicación
          {" "}{item.activePublicationId ? <a href={"detalle.html?id=" + item.activePublicationId}>
            {item.publicationTitle || "Ver publicación"}</a> : (item.publicationTitle || "cerrada")}.</> : "Nueva notificación"}</p>
        <button className="inbox-action" disabled={saving !== null} onClick={() => change(item)}>
          {unread ? "Marcar como leída" : "Marcar como no leída"}</button>
      </li>;
    })}</ul>
    {actionError && <p role="alert">{actionError}</p>}
    {result.totalPages > 1 && <nav className="notification-meta" aria-label="Páginas de notificaciones">
      <button className="btn btn-outline" disabled={!page || saving !== null} onClick={() => load(page - 1)}>Anterior</button>
      <span>Página {page + 1} de {result.totalPages}</span>
      <button className="btn btn-outline" disabled={page + 1 >= result.totalPages || saving !== null}
        onClick={() => load(page + 1)}>Siguiente</button></nav>}
  </>;
}

if (requerirSesion()) createRoot(document.getElementById("inbox")).render(<Inbox />);

