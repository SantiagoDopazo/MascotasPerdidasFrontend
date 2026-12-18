import { CardSkeletons, MapSkeleton } from "./PublicationSkeletons.jsx";
import { lazy, Suspense, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import RadiusFilter from "./RadiusFilter.jsx";
import DateFilter from "./DateFilter.jsx";
import { prepareCalendar } from "./DateDialog.jsx";
import PublicationCard from "./PublicationCard.jsx";
import PublicationRequest from "./PublicationRequest.jsx";
import ZonePicker from "./ZonePicker.jsx";
import { listUrl } from "./public-api.js";
import { feedLink } from "./navigation.js";

const PublicationMap = lazy(() => import("./PublicationMap.jsx"));
const speciesOptions = { DOG: "Perros", CAT: "Gatos" };
const situationOptions = { LOST: "Perdidos", FOUND: "Encontrados" };
const shortDate = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeZone: "UTC" });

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
  const resultsHeading = useRef(null);
  const filters = {
    latitude: search.get("latitude") || "",
    longitude: search.get("longitude") || "",
    radiusKm: search.get("radiusKm") || "",
    dateFrom: search.get("dateFrom") || "",
    areaId: (search.get("areaId") || "").trim(),
    zoneId: (search.get("zoneId") || "").trim(),
    species: Object.hasOwn(speciesOptions, search.get("species")) ? search.get("species") : "",
    type: Object.hasOwn(situationOptions, search.get("type")) ? search.get("type") : "",
  };
  const start = new Date(filters.dateFrom + "T00:00:00Z");
  const summary = [speciesOptions[filters.species], situationOptions[filters.type],
    filters.dateFrom && (Number.isNaN(start.getTime()) ? "Fecha inválida" : "Desde el " + shortDate.format(start))].filter(Boolean);
  const hasFilters = Boolean(filters.radiusKm || filters.zoneId || filters.areaId || summary.length);
  const isMap = search.get("view") === "map";
  const alternate = new URLSearchParams(search);
  if (isMap) alternate.delete("view");
  else alternate.set("view", "map");
  const page = Number(search.get("page"));
  const radiusMap = Boolean(isMap && filters.radiusKm);
  const url = listUrl(filters, Number.isSafeInteger(page) && page >= 0 && page <= 2147483647 ? page : 0, radiusMap);

  const firstPage = new URLSearchParams(search);
  firstPage.delete("page");
  const resetLink = feedLink(new URLSearchParams(isMap ? { view: "map" } : {}));

  function applyFilters(changes = {}) {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, ...changes })) {
      if (value) next.set(key, value);
    }
    if (isMap) next.set("view", "map");
    const href = feedLink(next);
    if (href !== location.pathname + location.search + location.hash) {
      navigate(href, { state: { appliedFilters: true } });
    }
  }

  return <>
    <form className="filters" action="publicaciones.html#publicaciones" method="get" role="search"
      onSubmit={event => {
        event.preventDefault();
        applyFilters();
        resultsHeading.current.focus({ preventScroll: true });
        resultsHeading.current.scrollIntoView({ block: "start", behavior: "instant" });
      }}>
      <div className="zone-search">
        <div>
          <label htmlFor="busqueda">Barrio, localidad o partido</label>
          <ZonePicker id="busqueda" selectedId={filters.areaId ? "area:" + filters.areaId : filters.zoneId}
            onSelect={(id, place) => applyFilters({
              areaId: place?.kind === "AREA" ? place.id : "", zoneId: place?.kind === "AREA" ? "" : id,
              latitude: "", longitude: "", radiusKm: ""
            })} />
        </div>
        <button className="btn" type="submit">Buscar</button>
      </div>
      <RadiusFilter filters={filters} onApply={applyFilters} />
      <details onToggle={event => { if (event.currentTarget.open) prepareCalendar(); }}>
        <summary>Más filtros{summary.length > 0 && <span className="filter-summary"> · {summary.join(" · ")}</span>}</summary>
        <div className="filter-options">
          <label>Tipo de animal<select name="species" value={filters.species} onChange={event => applyFilters({ species: event.target.value })}>
            <option value="">Perros y gatos</option>
            {Object.entries(speciesOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <label>Situación<select name="type" value={filters.type} onChange={event => applyFilters({ type: event.target.value })}>
            <option value="">Perdidos y encontrados</option>
            {Object.entries(situationOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>

          <DateFilter type={filters.type} value={filters.dateFrom} onChange={dateFrom => applyFilters({ dateFrom })} />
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
    <PublicationRequest key={url} url={url} fallback={<>
      <p className="results-count" aria-hidden="true"><span className="results-count-placeholder skeleton" /></p>
      {isMap ? <MapSkeleton /> : <CardSkeletons />}
    </>}>{data => {
      const { content, totalElements, number, totalPages } = radiusMap
        ? { content: data, totalElements: data.length, number: 0, totalPages: 1 } : data;
      return <>
      {content.length ? <>
        <div className="results-meta">
          <p role="status">{totalElements} {totalElements === 1 ? "publicación" : "publicaciones"}</p>
          {hasFilters && <a href={resetLink}>Limpiar filtros</a>}
        </div>
        {isMap ? <Suspense fallback={<MapSkeleton />}>
          {totalPages > 1 && <p>En el mapa se muestran los {content.length} avisos de esta página.</p>}
          <PublicationMap items={content} search={search} radiusKm={radiusMap ? filters.radiusKm : null}
            latitude={filters.latitude} longitude={filters.longitude} />
        </Suspense> : <div className="pets-grid">{content.map(p => <PublicationCard key={p.id} publication={p} search={search} />)}</div>}
      </> : <div className="empty-message feed-empty">
        {number > 0 ? <>
          <p>Esta página no tiene publicaciones.</p>
          <Link to={feedLink(firstPage)}>Volver a la primera página</Link>
        </> : hasFilters ? <>
          <p>No encontramos avisos con esos filtros.</p>
          <a href={resetLink}>Limpiar filtros</a>
        </> : <p>Todavía no hay avisos publicados.</p>}
      </div>}
      {content.length > 0 && <Pagination search={search} number={number} totalPages={totalPages} />}
    </>}}</PublicationRequest>
  </>;
}

