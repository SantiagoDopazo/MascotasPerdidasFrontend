import { useEffect, useState } from "react";
import { authenticated } from "../auth/session.js";
import ReasonOptions from "./ReasonOptions.jsx";
import ReportCard from "./ReportCard.jsx";
import "./reports.css";

const endpoint = "/api/moderation/publications";

export default function ReportInbox() {
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState({ term: "", category: "", repeated: false, byCount: false, page: 0 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);

  function filter(changes) {
    setQuery(current => ({ ...current, page: 0, ...changes }));
    setResult(null);
    setNotice("");
  }

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    authenticated(endpoint + "?" + new URLSearchParams(query), { signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(0, data.totalPages - 1);
        if (query.page > lastPage) setQuery(current => ({ ...current, page: lastPage }));
        else setResult(data);
      }).catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [query, revision]);

  function refresh(message) {
    setNotice(message);
    setRevision(value => value + 1);
  }

  return <>
    <h1>Reportes pendientes</h1>
    <form className="report-filters" role="search" onSubmit={event => {
      event.preventDefault();
      filter({ term: term.trim() });
    }}>
      <label className="form-group">Buscar por aviso, motivo o denunciante
        <input type="search" value={term} placeholder="Título, número de aviso, motivo o email"
          onChange={event => setTerm(event.target.value)} />
      </label>
      <button className="btn" type="submit">Buscar</button>
      <label className="report-order"><span id="filter-reason-label">Motivo</span>
        <select aria-labelledby="filter-reason-label" value={query.category} onChange={event => filter({ category: event.target.value })}>
          <option value="">Todos los motivos</option>
          <ReasonOptions />
        </select>
      </label>
      <label className="report-order">Ordenar por
        <select value={query.byCount ? "count" : "recent"} onChange={event => filter({ byCount: event.target.value === "count" })}>
          <option value="recent">Último reporte</option><option value="count">Más reportes</option>
        </select>
      </label>
      <label className="report-repeated"><input type="checkbox" checked={query.repeated}
        onChange={event => filter({ repeated: event.target.checked })} /> Solo con varios reportes</label>
    </form>
    <p role="status">{notice}</p>
    {error ? <div role="alert">{error} <button className="btn btn-outline" onClick={() => refresh("")}>Reintentar</button></div>
      : !result ? <p role="status">Buscando reportes…</p> : <>
        {result.totalElements === 0 ? <p>{query.term || query.category || query.repeated ? "No hay publicaciones que coincidan con los filtros." : "No hay reportes pendientes."}</p>
          : <p role="status">{result.totalElements} {result.totalElements === 1 ? "publicación" : "publicaciones"} con reportes pendientes</p>}
        {result.content.map(group => <ReportCard key={group.publicationId} group={group} onResolve={refresh} />)}
        {result.totalPages > 1 && <nav className="report-actions" aria-label="Páginas de publicaciones reportadas">
          <button className="btn btn-outline" disabled={!query.page} onClick={() => filter({ page: query.page - 1 })}>Anterior</button>
          <span>Página {query.page + 1} de {result.totalPages}</span>
          <button className="btn btn-outline" disabled={query.page + 1 >= result.totalPages} onClick={() => filter({ page: query.page + 1 })}>Siguiente</button>
        </nav>}
      </>}
  </>;
}
