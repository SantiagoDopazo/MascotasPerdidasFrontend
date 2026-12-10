import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { requerirSesion } from "../shared/ui.js";
import { historyUrl, inboxUrl, readPage, threadLink } from "./api.js";
import Composer from "./Composer.jsx";

const timestamp = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });
function Time({ date }) {
  return <time dateTime={date}>{timestamp.format(new Date(date))}</time>;
}

function PublicationLink({ item }) {
  if (item.publicationActive === false) return <span>Aviso inactivo</span>;
  return <a href={"detalle.html?id=" + item.publicationId}
    aria-label={"Ver publicación: " + item.publicationTitle}>Ver publicación</a>;
}

function Inbox({ items }) {
  if (!items.length) return <p className="inbox-empty">Todavía no tenés conversaciones. Podés contactar al autor desde una publicación.</p>;
  return <ul className="chat-list">{items.map(item => <li key={item.id}>
    <a className="chat-thread-link" href={threadLink(item.id)}>
      <div className="chat-row"><strong>{item.otherParticipant.username}</strong><Time date={item.lastMessage.sentAt} /></div>
      <span className="chat-title">Sobre el aviso «{item.publicationTitle}»</span>
      <span className="chat-preview">{item.lastMessage.body}</span>
    </a>
    <div className="chat-publication chat-list-publication"><PublicationLink item={item} /></div>
  </li>)}</ul>;
}

function Chat({ id, user }) {
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const url = id ? historyUrl(id) : inboxUrl;
  useEffect(() => {
    let active = true;
    let loading = false;
    const controller = new AbortController();
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const data = await readPage(url, page, controller.signal);
        if (active) { setResult(data); setError(""); }
      } catch (failure) {
        if (active && requerirSesion()) setError(failure.message);
      } finally { loading = false; }
    }
    load();
    const refresh = () => { if (page === 0 && !document.hidden) load(); };
    const timer = window.setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [url, page, version]);

  function navigate(nextPage) {
    setResult(null);
    setError("");
    setPage(nextPage);
    setVersion(n => n + 1);
  }
  return <>
    {id && <a href="mensajes.html">Volver a mensajes</a>}
    <header className="chat-heading">
      <h1>{id ? result?.otherUsername || "Conversación" : "Mensajes"}</h1>
      {id && result?.publicationTitle && <p className="chat-publication">
        Sobre el aviso «{result.publicationTitle}» · <PublicationLink item={result} />
      </p>}
    </header>
    {error && <div role="alert"><p>{error}</p><button className="btn btn-outline" onClick={() => navigate(page)}>Reintentar</button></div>}
    {!result && !error && <p role="status">Cargando {id ? "mensajes" : "conversaciones"}…</p>}
    {result && <>
      {id ? <ol className="chat-history" aria-label="Mensajes de esta conversación">
        {result.content.slice().reverse().map(message => {
          const mine = message.senderId === user.id;
          return <li key={message.id} className={mine ? "mine" : ""}>
            <strong>{mine ? "Vos" : result.otherUsername || "Interlocutor"}</strong>
            <p>{message.body}</p><Time date={message.sentAt} />
          </li>;
        })}
      </ol> : <Inbox items={result.content} />}
      {result.totalPages > 1 && <nav aria-label="Paginación" className="notification-meta">
        <button className="btn btn-outline" disabled={!page} onClick={() => navigate(page - 1)}>Más recientes</button>
        <span>{page + 1} de {result.totalPages}</span>
        <button className="btn btn-outline" disabled={page + 1 >= result.totalPages} onClick={() => navigate(page + 1)}>Anteriores</button>
      </nav>}
    </>}
    {id && result && <Composer url={url} label="Tu respuesta" onSent={message => {
      if (page) navigate(0);
      else {
        setResult(current => ({ ...current, content: [message, ...current.content.filter(item => item.id !== message.id)].slice(0, current.size) }));
        setVersion(n => n + 1);
      }
    }} />}
  </>;
}

const user = requerirSesion();
const id = new URLSearchParams(location.search).get("id");
if (user) createRoot(document.getElementById("chat")).render(
  id !== null && !/^[1-9]\d*$/.test(id)
    ? <p role="alert">El enlace de la conversación es inválido. <a href="mensajes.html">Volver a mensajes</a></p>
    : <Chat id={id} user={user} />
);

