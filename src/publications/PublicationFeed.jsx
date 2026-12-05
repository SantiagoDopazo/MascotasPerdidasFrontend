import { CardSkeletons, MapSkeleton } from "./PublicationSkeletons.jsx";
import { lazy, Suspense, useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import DateFilter from "./DateFilter.jsx";
import PublicationCard from "./PublicationCard.jsx";
import PublicationRequest from "./PublicationRequest.jsx";
import { listUrl } from "./public-api.js";
import { feedLink } from "./navigation.js";
import { speciesNames } from "./presentation.js";

const PublicationMap = lazy(() => import("./PublicationMap.jsx"));

function Pagination({ number, totalPages, search }) {
  if (totalPages < 2) return null;
  function pageLink(page) {
    const params = new URLSearchParams(search);
    params.set("page", page);
    return feedLink(params);
  }
  return <nav className="feed-pagination" aria-label="Páginas de publicaciones">
    {number > 0 && <Link className="btn btn-outline" to={pageLink(number - 1)}>Anterior</Link>}
    <span>Página {number + 1} de {totalPages}</span>
    {number + 1 < totalPages && <Link className="btn btn-outline" to={pageLink(number + 1)}>Siguiente</Link>}
  </nav>;
}

export default function PublicationFeed({ search }) {
  const navigate = useNavigate();
  const location = useLocation();
  const zoneInput = useRef(null);
  const resultsHeading = useRef(null);
  const pendingSearch = useRef(null);
  const filters = {
    dateFrom: search.get("dateFrom") || "",
    zone: (search.get("zone") || "").trim(),
    species: Object.hasOwn(speciesNames, search.get("species")) ? search.get("species") : "",
    type: ["LOST", "FOUND"].includes(search.get("type")) ? search.get("type") : "",
  };
  const extraFilters = [filters.species, filters.type, filters.dateFrom].filter(Boolean).length;
  const isMap = search.get("view") === "map";
  const alternate = new URLSearchParams(search);
  if (isMap) alternate.delete("view");
  else alternate.set("view", "map");
  const page = Number(search.get("page"));
  const url = listUrl(filters, Number.isSafeInteger(page) && page >= 0 && page <= 2147483647 ? page : 0);
  useLayoutEffect(() => {
    if (zoneInput.current.value.trim() !== filters.zone) zoneInput.current.value = filters.zone;
    return () => clearTimeout(pendingSearch.current);
  }, [location.key, filters.zone]);

  function applyFilters(form, replace = false, dateFrom) {
    clearTimeout(pendingSearch.current);
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      if (value.trim()) next.set(key, value.trim());
    }
    if (dateFrom !== undefined) {
      if (dateFrom) next.set("dateFrom", dateFrom);
      else next.delete("dateFrom");
    }
    if (isMap) next.set("view", "map");
    const href = feedLink(next);
    if (href !== location.pathname + location.search + location.hash) {
      navigate(href, { replace, state: { appliedFilters: true } });
    }
  }

  return <>
    <form className="filters" action="publicaciones.html#publicaciones" method="get" role="search"
      onSubmit={event => {
        event.preventDefault();
        applyFilters(event.currentTarget);
        resultsHeading.current.focus({ preventScroll: true });
        resultsHeading.current.scrollIntoView({ block: "start", behavior: "instant" });
      }}>
      <div className="zone-search">
        <label>Barrio o localidad
          <input ref={zoneInput} id="busqueda" name="zone" placeholder="Ej. Almagro" defaultValue={filters.zone}
            onChange={event => {
              const form = event.currentTarget.form;
              clearTimeout(pendingSearch.current);
              pendingSearch.current = setTimeout(() => applyFilters(form, true), 350);
            }} />
        </label>
        <button className="btn" type="submit">Buscar</button>
      </div>
      <details>
        <summary>Más filtros{extraFilters > 0 && ` (${extraFilters})`}</summary>
        <div className="filter-options">
          <label>Especie<select name="species" value={filters.species} onChange={event => applyFilters(event.currentTarget.form)}>
            <option value="">Perros y gatos</option><option value="DOG">Perros</option><option value="CAT">Gatos</option>
          </select></label>
          <label>Situación<select name="type" value={filters.type} onChange={event => applyFilters(event.currentTarget.form)}>
            <option value="">Perdidos y encontrados</option><option value="LOST">Perdidos</option><option value="FOUND">Encontrados</option>
          </select></label>
          <DateFilter type={filters.type} value={filters.dateFrom}
            onChange={(form, dateFrom) => applyFilters(form, false, dateFrom)} />
        </div>
      </details>
    </form>
    <div className="feed-heading">
      <h2 id="publicaciones" ref={resultsHeading} tabIndex={-1}>Publicaciones</h2>
      <nav className="feed-views" aria-label="Vista de resultados">
        <Link className={"btn" + (isMap ? " btn-outline" : "")} aria-current={!isMap ? "page" : undefined}
          to={feedLink(isMap ? alternate : search)}>Lista</Link>
        <Link className={"btn" + (isMap ? "" : " btn-outline")} aria-current={isMap ? "page" : undefined}
          to={feedLink(isMap ? search : alternate)}>Mapa</Link>
      </nav>
    </div>
    <PublicationRequest key={url} url={url} fallback={isMap ? <MapSkeleton /> : <CardSkeletons />}>{({ content, totalElements, number, totalPages }) => <>
      {content.length ? <>
        <p className="results-count">{totalElements} {totalElements === 1 ? "publicación" : "publicaciones"}</p>
        {isMap ? <Suspense fallback={<MapSkeleton />}>
          {totalPages > 1 && <p>En el mapa se muestran los {content.length} avisos de esta página.</p>}
          <PublicationMap items={content} search={search} />
        </Suspense> : <div className="pets-grid">{content.map(p => <PublicationCard key={p.id} publication={p} search={search} />)}</div>}
      </> : <p className="empty-message">No se encontraron publicaciones. <Link to="/publicaciones.html">Ver todas</Link></p>}
      {content.length > 0 && <Pagination search={search} number={number} totalPages={totalPages} />}
    </>}</PublicationRequest>
  </>;
}

