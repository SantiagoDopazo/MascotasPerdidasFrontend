import { CardSkeletons } from "../publications/PublicationSkeletons.jsx";
import { useEffect, useState } from "react";
import { closePublication, obtenerMisPublicaciones } from "../publications/user-api.js";
import PublicationCard from "../publications/PublicationCard.jsx";

export default function MyPublications() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(null);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const [closingId, setClosingId] = useState(null);
  const [notice, setNotice] = useState("");

  async function close(item) {
    if (!window.confirm("¿Cerrar el aviso «" + item.title + "»? Dejará de aparecer en las búsquedas.")) return;
    setClosingId(item.id);
    setNotice("");
    try {
      await closePublication(item.id);
      setItems(previous => previous.map(p => p.id === item.id ? { ...p, status: "CLOSED" } : p));
      setNotice("Se cerró el aviso «" + item.title + "».");
    } catch (err) {
      if ([403, 404, 409].includes(err.status)) {
        setPage(0);
        setAttempt(value => value + 1);
        setNotice("El aviso cambió. Revisá su estado actualizado.");
      } else {
        setNotice(err.message);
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

  return <>
    <div className="panel-header">
      <h2 className="panel-title">Mis publicaciones</h2>
      {total !== null && <span className="panel-count">{total}</span>}
    </div>
    {notice && <p className="profile-notice" role="status">{notice}</p>}
    <div className="pets-grid pets-grid-sm">
      {items.map(item => <PublicationCard key={item.id} publication={item}>
        {item.status === "ACTIVE" && <button type="button" className="btn btn-outline close-publication"
          disabled={closingId !== null} onClick={() => close(item)}>
          {closingId === item.id ? "Cerrando…" : "Cerrar publicación"}
        </button>}
      </PublicationCard>)}
    </div>
    {loading && <CardSkeletons compact />}
    {error && <div><p role="alert">{error}</p><button className="btn btn-outline"
      onClick={() => setAttempt(attempt + 1)}>Reintentar</button></div>}
    {!loading && !error && (more ? <button className="btn btn-outline" onClick={() => setPage(page + 1)}>Ver más</button>
      : items.length === 0 && <p>Todavía no publicaste ninguna mascota.</p>)}
  </>;
}

