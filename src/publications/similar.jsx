import { useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../shared/ui.js";
import { PetPhoto, PhotoLoader, Situation } from "./PetMedia.jsx";
import PublicationRequest from "./PublicationRequest.jsx";
import { detailUrl } from "./public-api.js";
import { canCompare, loadSimilar, rankSimilar, similarUrl } from "./similar-api.js";
import { dateFormat, speciesNames } from "./presentation.js";

const percent = new Intl.NumberFormat("es-AR", { style: "percent", maximumFractionDigits: 0 });

function detailLink(id) {
  return "/detalle.html?" + new URLSearchParams({ id });
}

function Similarity({ value }) {
  if (value === null) return null;
  return <div className="similarity">
    <p>Parecido visual <strong>{percent.format(value)}</strong></p>
    <span className="similarity-bar" aria-hidden="true"><span style={{ width: (value * 100) + "%" }} /></span>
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
      <h2><a href={detailLink(item.id)}>{item.title}</a></h2>
      <p className="pet-zona">{[speciesNames[item.species], item.zone].filter(Boolean).join(" · ")}</p>
      {item.date && <p className="pet-fecha">{item.type === "LOST" ? "Se perdió el " : "Se encontró el "}
        <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time></p>}
      <Similarity value={item.similarity} />
    </div>
  </li>;
}

function SimilarResults({ publication, initial }) {
  const [result, setResult] = useState(initial);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!result.processing || error) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const data = await loadSimilar(similarUrl(publication.id), controller.signal);
        if (!controller.signal.aborted) setResult(data);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof TypeError ? "No pudimos actualizar los resultados." : failure.message);
      }
    }, 3000);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [publication.id, result, error]);

  if (error) return <div className="empty-message" role="alert">
    <p>{error}</p>
    <button className="btn btn-outline" onClick={() => setError("")}>Reintentar</button>
  </div>;
  if (result.undetected) return <div className="empty-message similar-empty" role="status">
    <p>No pudimos reconocer un {speciesNames[publication.species].toLowerCase()} en las fotos del aviso.</p>
    <p>Si el aviso es tuyo, agregá una foto con buena luz donde se vea la mascota completa.</p>
  </div>;
  const items = rankSimilar(result.items, publication.id);
  if (!items.length && !result.processing) return <div className="empty-message similar-empty" role="status">
    <p>Todavía no hay otros avisos con fotos para comparar.</p>
    <a className="btn btn-outline" href="/publicaciones.html#publicaciones">Ver todas las publicaciones</a>
  </div>;
  return <>
    <div className="similar-toolbar">
      <p className="results-count" role="status">
        {result.processing ? "Estamos analizando fotos. Los resultados se actualizan solos."
          : items.length === 1 ? "1 aviso para comparar" : items.length + " avisos ordenados por parecido"}
      </p>
    </div>
    {items.length ? <ol className="similar-list">{items.map(item => <SimilarItem key={item.id} item={item} />)}</ol>
      : <SimilarSkeleton />}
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
      <h1>Mascotas similares a «{publication.title}»</h1>
      <p>Comparamos fotos de {publication.species === "DOG" ? "perros" : "gatos"} {publication.type === "LOST" ? "encontrados" : "perdidos"}.
        Revisá cada aviso para saber si es la misma mascota.</p>
    </header>
    {canCompare(publication.photos) ? <PublicationRequest url={similarUrl(publication.id)} load={loadSimilar} fallback={<SimilarSkeleton />}>
      {result => <SimilarResults initial={result} publication={publication} />}
    </PublicationRequest> : <p className="empty-message">Este aviso no tiene fotos subidas a la aplicación para comparar.</p>}
  </>;
}

const id = new URLSearchParams(location.search).get("id");
createRoot(document.getElementById("similar-page")).render(/^[1-9]\d*$/.test(id || "")
  ? <PublicationRequest url={detailUrl(id)} fallback={<SimilarSkeleton />}>
      {publication => <SimilarPage publication={publication} />}
    </PublicationRequest>
  : <p role="alert">El enlace de la publicación es inválido.</p>);

