import { useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../shared/ui.js";
import { PetPhoto, PhotoLoader, Situation } from "./PetMedia.jsx";
import PublicationRequest from "./PublicationRequest.jsx";
import { detailUrl } from "./public-api.js";
import { loadSimilar, rankSimilar, similarUrl, similarityLevel } from "./similar-api.js";
import { dateFormat, speciesNames } from "./presentation.js";

const percent = new Intl.NumberFormat("es-AR", { style: "percent", maximumFractionDigits: 0 });

function detailLink(id) {
  return "/detalle.html?" + new URLSearchParams({ id });
}

function Similarity({ value }) {
  if (value === null) return null;
  const { label, tone } = similarityLevel(value);
  return <div className={"similarity similarity-" + tone}>
    <p><strong>{label}</strong> · {percent.format(value)} de parecido</p>
    <span className="similarity-bar" aria-hidden="true"><span style={{ width: percent.format(value) }} /></span>
  </div>;
}

function SimilarItem({ item }) {
  const best = item.rank === 1;
  return <li className={"similar-item" + (best ? " similar-best" : "")}>
    <span className="similar-rank"><span className="visually-hidden">Puesto </span>{item.rank}</span>
    <div className="similar-photo">
      <PetPhoto url={item.photoUrl ?? item.coverUrl} title={item.title} species={item.species} priority={item.rank <= 2} />
      <Situation type={item.type} />
    </div>
    <div className="similar-body">
      {best && <p className="similar-best-label">Mejor coincidencia</p>}
      <h2><a href={detailLink(item.id)}>{item.title}</a></h2>
      <p className="pet-zona">{[speciesNames[item.species], item.zone].filter(Boolean).join(" · ")}</p>
      {item.date && <p className="pet-fecha">{item.type === "LOST" ? "Se perdió el " : "Se encontró el "}
        <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time></p>}
      <Similarity value={item.similarity} />
    </div>
  </li>;
}

const filters = [
  { value: "ALL", label: "Todos" },
  { value: "FOUND", label: "Encontrados" },
  { value: "LOST", label: "Perdidos" },
];

function SimilarResults({ items }) {
  const [filter, setFilter] = useState("ALL");
  if (!items.length) return <div className="empty-message similar-empty">
    <p>Todavía no encontramos mascotas parecidas.</p>
    <p>Cuando se publiquen avisos con fotos parecidas, van a aparecer acá.</p>
    <a className="btn btn-outline" href="/publicaciones.html#publicaciones">Ver todas las publicaciones</a>
  </div>;
  const visible = filter === "ALL" ? items : items.filter(item => item.type === filter);
  return <>
    <div className="similar-toolbar">
      <p className="results-count" role="status">
        {items.length === 1 ? "1 aviso parecido" : items.length + " avisos parecidos"}, del más parecido al menos parecido
      </p>
      <div className="similar-filters" role="group" aria-label="Filtrar por situación">
        {filters.map(option => <button key={option.value} type="button" aria-pressed={filter === option.value}
          className={"btn btn-sm" + (filter === option.value ? "" : " btn-outline")}
          onClick={() => setFilter(option.value)}>
          {option.label} ({option.value === "ALL" ? items.length : items.filter(item => item.type === option.value).length})
        </button>)}
      </div>
    </div>
    {visible.length ? <ol className="similar-list">{visible.map(item => <SimilarItem key={item.id} item={item} />)}</ol>
      : <p className="empty-message">No hay avisos {filter === "LOST" ? "de pérdida" : "de hallazgo"} entre los parecidos.</p>}
  </>;
}

function SimilarSkeleton() {
  return <div role="status">
    <span className="visually-hidden">Buscando mascotas parecidas…</span>
    <ol className="similar-list" aria-hidden="true">{[0, 1, 2].map(index => <li className="similar-item" key={index}>
      <span className="similar-rank skeleton" />
      <div className="similar-photo photo-placeholder"><PhotoLoader /></div>
      <div className="similar-body skeleton-lines">
        <span className="skeleton skeleton-heading" /><span className="skeleton" /><span className="skeleton skeleton-short" />
      </div>
    </li>)}</ol>
  </div>;
}

function SimilarPage({ publication }) {
  const cover = publication.photos?.[0];
  useLayoutEffect(() => {
    document.title = "Similares a " + publication.title + " | Mascotas Perdidas";
  }, [publication.title]);
  return <>
    <a className="detail-back" href={detailLink(publication.id)}><span aria-hidden="true">← </span>Volver al aviso</a>
    <header className="similar-hero">
      <div className="similar-reference">
        <PetPhoto url={cover?.url} title={publication.title} species={publication.species} priority />
      </div>
      <div>
        <p className="similar-eyebrow">Búsqueda por parecido</p>
        <h1>Mascotas similares a «{publication.title}»</h1>
        <p>Comparamos las fotos de este aviso con las de otros avisos activos y te mostramos primero las más parecidas.
          Revisá cada aviso para confirmar si es la misma mascota.</p>
      </div>
    </header>
    {cover ? <PublicationRequest url={similarUrl(publication.id)} load={loadSimilar} fallback={<SimilarSkeleton />}>
      {items => <SimilarResults items={rankSimilar(items, publication.id)} />}
    </PublicationRequest> : <p className="empty-message">Este aviso no tiene fotos, así que no podemos buscar mascotas parecidas.</p>}
  </>;
}

const id = new URLSearchParams(location.search).get("id");
createRoot(document.getElementById("similar-page")).render(/^[1-9]\d*$/.test(id || "")
  ? <PublicationRequest url={detailUrl(id)} fallback={<SimilarSkeleton />}>
      {publication => <SimilarPage publication={publication} />}
    </PublicationRequest>
  : <p role="alert">El enlace de la publicación es inválido.</p>);
