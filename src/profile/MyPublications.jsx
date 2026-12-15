import { CardSkeletons } from "../publications/PublicationSkeletons.jsx";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { closePublication, obtenerMisPublicaciones } from "../publications/user-api.js";
import EditPublication from "./EditPublication.jsx";
import PublicationCard from "../publications/PublicationCard.jsx";
import { SimilarLink } from "../publications/SimilarLink.jsx";
import { canCompare } from "../publications/similar-api.js";

function ConfirmClose({ item, onCancel, onConfirm }) {
  const dialog = useRef(null);
  const [outcome, setOutcome] = useState("");
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className="dialog profile-confirm close-publication" aria-labelledby="close-title"
    aria-describedby="close-description" onClose={onCancel}>
    <h2 id="close-title">¿Cerrar el aviso «{item.title}»?</h2>
    <p id="close-description">{item.moderationStatus === "WITHDRAWN"
      ? "El aviso ya fue retirado del listado. Al cerrar la búsqueda, quedará como cerrado en tu perfil."
      : "Dejará de aparecer en las búsquedas. Vas a poder seguir viéndolo en tu perfil."}</p>
    <fieldset className="choice-group">
      <legend>¿Cómo terminó la búsqueda?</legend>
      <div className="publication-choices">
        <label><input type="radio" name="outcome" value="REUNITED" checked={outcome === "REUNITED"}
          onChange={event => setOutcome(event.target.value)} />Volvió a casa</label>
        <label><input type="radio" name="outcome" value="SEARCH_ENDED" checked={outcome === "SEARCH_ENDED"}
          onChange={event => setOutcome(event.target.value)} />Dejé de buscar</label>
      </div>
    </fieldset>
    <div className="dialog-actions">
      <button type="button" className="btn btn-outline" autoFocus onClick={() => dialog.current.close()}>Cancelar</button>
      <button type="button" className="btn" disabled={!outcome} onClick={() => {
        dialog.current.close();
        onConfirm(item, outcome);
      }}>Cerrar publicación</button>
    </div>
  </dialog>;
}

export default function MyPublications() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(null);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const [closingId, setClosingId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState(null);
  const trigger = useRef(null);
  const noticeElement = useRef(null);

  useLayoutEffect(() => {
    if (notice?.focus) noticeElement.current?.focus();
  }, [notice]);

  async function close(item, outcome) {
    setClosingId(item.id);
    setNotice(null);
    try {
      await closePublication(item.id, outcome);
      setItems(previous => previous.map(p => p.id === item.id ? { ...p, status: "CLOSED", closureOutcome: outcome } : p));
      setNotice({ id: item.id, text: "Se cerró el aviso «" + item.title + "».", focus: document.activeElement === trigger.current });
    } catch (err) {
      if ([403, 404, 409].includes(err.status)) {
        setItems([]);
        setMore(false);
        setTotal(null);
        setLoading(true);
        setPage(0);
        setAttempt(value => value + 1);
        setNotice({ text: "El aviso «" + item.title + "» ya no está disponible para cerrar.", focus: document.activeElement === trigger.current });
      } else {
        setNotice({ id: item.id, text: err.message });
      }
    } finally {
      setClosingId(null);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    obtenerMisPublicaciones(page).then(result => {
      if (!active) return;
      setItems(previous => page ? [...previous, ...result.content] : result.content);
      setMore(page + 1 < result.totalPages);
      setTotal(result.totalElements);
    }).catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, attempt]);

  const feedback = notice && <p ref={noticeElement} tabIndex={-1} className="profile-notice" role="status">{notice.text}</p>;
  return <>
    <div className="panel-header">
      <h2 className="panel-title">Mis publicaciones</h2>
      {total !== null && <span className="panel-count">{total}</span>}
    </div>
    {!notice?.id && feedback}
    <div className="pets-grid pets-grid-sm">
      {items.map(item => <PublicationCard key={item.id} publication={item}>
        {item.closureOutcome && <p>{item.closureOutcome === "REUNITED" ? "Volvió a casa" : "Dejé de buscar"}</p>}
        {item.status === "ACTIVE" && item.moderationStatus !== "WITHDRAWN" && <>
          {canCompare(item.photos) && <SimilarLink id={item.id} title={item.title} />}
          <button type="button" className="btn btn-outline publication-action" aria-haspopup="dialog"
            onClick={() => setEditing(item)}>Editar aviso</button>
        </>}
        {item.status === "ACTIVE" && <button type="button" className="btn btn-outline publication-action"
          aria-haspopup="dialog" aria-disabled={closingId !== null} onClick={event => {
            if (closingId !== null) return;
            trigger.current = event.currentTarget;
            setSelected(item);
          }}>
          {closingId === item.id ? "Cerrando…" : "Cerrar publicación"}
        </button>}
        {notice?.id === item.id && feedback}
      </PublicationCard>)}
    </div>
    {loading && <CardSkeletons compact />}
    {error && <div><p role="alert">{error}</p><button className="btn btn-outline"
      onClick={() => setAttempt(attempt + 1)}>Reintentar</button></div>}
    {!loading && !error && (more ? <button className="btn btn-outline" onClick={() => setPage(page + 1)}>Ver más</button>
      : items.length === 0 && <p>Todavía no publicaste ninguna mascota.</p>)}
    {editing && <EditPublication item={editing} onDismiss={() => setEditing(null)} onSaved={() => {
      setEditing(null);
      setPage(0);
      setItems([]);
      setLoading(true);
      setMore(false);
      setAttempt(value => value + 1);
      setNotice({ text: "Se guardaron los cambios del aviso.", focus: true });
    }} />}
    {selected && <ConfirmClose item={selected} onCancel={() => setSelected(null)} onConfirm={close} />}
  </>;
}
