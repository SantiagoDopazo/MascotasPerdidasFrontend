import { useEffect, useState } from "react";
import { usuarioActual } from "../auth/session.js";
import { detailUrl, readPublicationData } from "./public-api.js";
import { createComment } from "./user-api.js";

const MAX_COMMENT_LENGTH = 500;
const timestamp = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

function CommentList({ comments }) {
  if (!comments.length) return null;
  return <ul className="comment-list">{comments.map(comment => <li key={comment.id}>
    <strong>{comment.author.username}</strong>{" "}
    <time dateTime={comment.createdAt}>{timestamp.format(new Date(comment.createdAt))}</time>
    <p>{comment.text}</p>
  </li>)}</ul>;
}

export default function PublicationComments({ id }) {
  const [comments, setComments] = useState([]);
  const [posted, setPosted] = useState([]);
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [listState, setListState] = useState("loading");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [feedback, setFeedback] = useState("");
  const length = Array.from(text).length;
  const tooLong = length > MAX_COMMENT_LENGTH;
  const canSubmit = text.trim().length > 0 && !tooLong && !sending && !unavailable;
  const loginUrl = "login.html?volver=" + encodeURIComponent("detalle.html?id=" + id);

  useEffect(() => {
    const controller = new AbortController();
    readPublicationData(detailUrl(id) + "/comments?page=" + page, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setComments(previous => [...previous, ...result.content]);
      setListState(result.number + 1 < result.totalPages ? "more" : "complete");
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error.status === 404) setUnavailable(true);
      setListState("error");
    });
    return () => controller.abort();
  }, [id, page, attempt]);

  async function submit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    setSending(true);
    setFeedback("");
    try {
      const comment = await createComment(id, text.trim());
      setPosted(previous => [...previous, comment]);
      setText("");
      setFeedback("Comentario publicado.");
    } catch (error) {
      if ([404, 409].includes(error.status)) setUnavailable(true);
      setFeedback(error.message);
    } finally {
      setSending(false);
    }
  }

  const loadedIds = new Set(comments.map(comment => comment.id));
  if (unavailable) return <section className="publication-comments"><h2>Comentarios</h2>
    <p role="status">Esta publicación ya no está disponible para comentar.</p>
  </section>;

  return <section className="publication-comments" aria-labelledby="comments-title">
    <h2 id="comments-title">Comentarios</h2>
    <CommentList comments={comments} />
    {listState === "loading" && <p role="status">Cargando comentarios…</p>}
    {listState === "error" && <p role="alert">No se pudieron cargar los comentarios.{" "}
      <button type="button" className="btn btn-outline" onClick={() => {
        setListState("loading");
        setAttempt(attempt + 1);
      }}>Reintentar</button></p>}
    {listState === "more" && <button type="button" className="btn btn-outline" onClick={() => {
      setListState("loading");
      setPage(page + 1);
    }}>Ver más comentarios</button>}
    <CommentList comments={posted.filter(comment => !loadedIds.has(comment.id))} />
    {listState === "complete" && !comments.length && !posted.length && <p>Todavía no hay comentarios.</p>}
    {usuarioActual() ? <form onSubmit={submit}>
      <div className="form-group">
        <label htmlFor="comment-text">Tu comentario</label>
        <textarea id="comment-text" rows="3" aria-describedby="comment-length" aria-invalid={tooLong} required value={text} readOnly={sending}
          onChange={event => setText(event.target.value)} />
        <small id="comment-length">{length} de {MAX_COMMENT_LENGTH} caracteres.
          {tooLong && " Acortá el comentario para publicarlo."}</small>
      </div>
      <button className="btn btn-primary" disabled={!canSubmit}>
        {sending ? "Publicando…" : "Publicar comentario"}
      </button>
    </form> : <p><a href={loginUrl}>Iniciá sesión</a> para comentar.</p>}
    <p role="status">{feedback}</p>
  </section>;
}

