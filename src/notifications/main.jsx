import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { requerirSesion } from "../shared/ui.js";
import { threadLink } from "../chat/api.js";
import { listNotifications, setReadStatus } from "./api.js";

const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" });

function NotificationRow({ item, busy, saving, error, onChange }) {
  const unread = item.readStatus === "UNREAD";
  return <li className={unread ? "is-unread" : ""}>
    <div className="inbox-heading">
      <p className="inbox-event">{item.type === "COMMENT"
        ? <><strong>{item.actor}</strong> comentó en tu publicación</>
        : item.type === "MESSAGE" ? <><strong>{item.actor}</strong> te envió un mensaje privado</> : "Recibiste una notificación"}</p>
      <span className="inbox-state" role="status">{unread ? "Sin leer" : "Leída"}</span>
    </div>
    {item.type === "MESSAGE" && <p className="inbox-title">{item.conversationId
      ? <a href={threadLink(item.conversationId)}>Abrir conversación sobre «{item.publicationTitle}»</a>
      : "Conversación no disponible"}</p>}
    {item.type === "COMMENT" && <p className="inbox-title">{item.activePublicationId
      ? <a href={"detalle.html?id=" + item.activePublicationId}>{item.publicationTitle || "Ver publicación"}</a>
      : <>{item.publicationTitle && <span>{item.publicationTitle}</span>} <small>Publicación no disponible</small></>}</p>}
    <div className="inbox-foot">
      <time dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time>
      <button className="inbox-action" aria-disabled={busy} onClick={() => { if (!busy) onChange(item); }}>
        {saving ? "Guardando…" : unread ? "Marcar como leída" : "Marcar como no leída"}
      </button>
    </div>
    {error && <p className="inbox-action-error" role="alert">{error}</p>}
  </li>;
}

function Inbox() {
  const [request, setRequest] = useState({ page: 0 });
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState(null);
  const [saving, setSaving] = useState(null);
  const busy = loading || saving !== null;

  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const data = await listNotifications(request.page, controller.signal);
        if (controller.signal.aborted) return;
        const lastPage = Math.max(0, data.totalPages - 1);
        if (request.page > lastPage) {
          setRequest({ page: lastPage });
          return;
        }
        setResult(data);
      } catch (error) {
        if (controller.signal.aborted || !requerirSesion()) return;
        if ([401, 403].includes(error.status)) setResult(null);
        setLoadError(error.message);
      }
      setLoading(false);
    }
    read();
    return () => controller.abort();
  }, [request]);

  function load(page) {
    setLoadError("");
    setActionError(null);
    setLoading(true);
    setRequest({ page });
  }

  async function change(item) {
    const status = item.readStatus === "UNREAD" ? "READ" : "UNREAD";
    setSaving(item.id);
    setActionError(null);
    try {
      await setReadStatus(item.id, status);
      setResult(current => ({ ...current, content: current.content.map(row =>
        row.id === item.id ? { ...row, readStatus: status } : row) }));
      window.dispatchEvent(new Event("notifications-changed"));
    } catch (error) {
      if (requerirSesion()) setActionError({ id: item.id, message: error.message });
    } finally {
      setSaving(null);
    }
  }

  return <>
    {result && <div className="inbox-toolbar">
      <span>{result.totalElements === 1 ? "1 notificación" : result.totalElements + " notificaciones"}</span>
      <button aria-disabled={busy} onClick={() => {
        if (busy) return;
        load(result.number);
        window.dispatchEvent(new Event("notifications-changed"));
      }}>Actualizar</button>
    </div>}
    {loading && <p role="status">{result ? "Actualizando notificaciones…" : "Cargando notificaciones…"}</p>}
    {loadError && <div className="inbox-load-error">
      <p role="alert">{loadError}{result && ` Seguís viendo la página ${result.number + 1}.`}</p>
      <button className="btn btn-outline" disabled={busy} onClick={() => load(request.page)}>Reintentar</button>
    </div>}
    {result && <>
      {!result.totalElements && <p className="inbox-empty">Acá vas a ver los mensajes privados y los comentarios que recibas.</p>}
      <ul className="inbox-list">{result.content.map(item => <NotificationRow key={item.id}
        item={item} busy={busy} saving={saving === item.id} onChange={change}
        error={actionError?.id === item.id ? actionError.message : ""} />)}</ul>
      {result.totalPages > 1 && <nav className="notification-meta" aria-label="Páginas de notificaciones">
        <button className="btn btn-outline" disabled={!result.number || busy} onClick={() => load(result.number - 1)}>Anterior</button>
        <span>Página {result.number + 1} de {result.totalPages}</span>
        <button className="btn btn-outline" disabled={result.number + 1 >= result.totalPages || busy}
          onClick={() => load(result.number + 1)}>Siguiente</button>
      </nav>}
    </>}
  </>;
}

if (requerirSesion()) createRoot(document.getElementById("inbox")).render(<Inbox />);

