import { DetailSkeleton } from "./PublicationSkeletons.jsx";
import { useNavigate } from "react-router-dom";
import { Situation } from "./PetMedia.jsx";
import SharePublication from "./SharePublication.jsx";
import PublicationComments from "./PublicationComments.jsx";
import PublicationSightings from "./PublicationSightings.jsx";
import ReportPublication from "../reports/ReportPublication.jsx";
import PublicationMatches from "./PublicationMatches.jsx";
import ContactAuthor from "../chat/ContactAuthor.jsx";
import { contactLink } from "./contact.js";
import PhotoGallery from "./PhotoGallery.jsx";
import { SimilarCallout } from "./SimilarLink.jsx";
import { canCompare } from "./similar-api.js";
import PublicationRequest from "./PublicationRequest.jsx";
import { usuarioActual, authenticated } from "../auth/session.js";
import { detailUrl } from "./public-api.js";
import { feedLink, plainClick } from "./navigation.js";
import { dateFormat, sizeNames, speciesNames } from "./presentation.js";

function PublicationContact({ contact }) {
  const link = contactLink(contact);
  return <p className="publication-contact"><strong>{link?.label ?? "Contacto"}:</strong>{" "}
    {link ? <a href={link.href}>{contact}</a> : contact}
  </p>;
}

function loadMemberDetail(url, signal) {
  return authenticated(url, { signal }, { 404: "Esta publicación ya no está disponible." });
}

function PublicationContent({ publication, loginUrl, sightingLoginUrl, startSighting, targetSighting }) {
  return <article className="panel publication-detail">
    <header className="detail-heading">
      <Situation type={publication.type} />
      <h1 id="detail-title">{publication.title}</h1>
      <p>{publication.zone} · <time dateTime={publication.date}>{dateFormat.format(new Date(publication.date))}</time></p>
      {Number.isFinite(publication.latitude) && Number.isFinite(publication.longitude) &&
        <a href={"https://www.google.com/maps/search/?" + new URLSearchParams({
          api: "1", query: publication.latitude + "," + publication.longitude
        })} target="_blank" rel="noopener noreferrer">Ver ubicación en el mapa</a>}
      {(!publication.status || publication.status === "ACTIVE") && canCompare(publication.photos) &&
        <SimilarCallout publication={publication} />}
    </header>
    <PhotoGallery photos={publication.photos} title={publication.title} species={publication.species} />
    <div className="publication-facts">
      <section className="pet-description">
        <h2>Descripción</h2>
        <p>{publication.description}</p>
        <dl className="pet-traits">
          <div><dt>Tipo de animal</dt><dd>{speciesNames[publication.species]}</dd></div>
          {publication.size && <div><dt>Tamaño</dt><dd>{sizeNames[publication.size]}</dd></div>}
          {publication.colors && <div><dt>Colores</dt><dd>{publication.colors}</dd></div>}
          {publication.distinctiveMarks && <div><dt>Señas particulares</dt><dd>{publication.distinctiveMarks}</dd></div>}
        </dl>
      </section>
      <div className="detail-contact">
        <p>Publicado por <strong>{publication.author.username}</strong></p>
        {publication.contactPhone && <PublicationContact contact={publication.contactPhone} />}
        {publication.contactEmail && <PublicationContact contact={publication.contactEmail} />}
        {publication.contact && <PublicationContact contact={publication.contact} />}
        <ContactAuthor publication={publication} loginUrl={loginUrl} />
        <SharePublication publication={publication} />
        <ReportPublication id={publication.id} loginUrl={loginUrl} />
      </div>
    </div>
    <PublicationSightings key={publication.id} publication={publication} loginUrl={sightingLoginUrl} startOpen={startSighting} targetId={targetSighting} />
    <PublicationComments id={publication.id} loginUrl={loginUrl} />
    {usuarioActual()?.id === publication.author.id && <PublicationMatches publication={publication} loginUrl={loginUrl} />}
  </article>;
}

export default function PublicationDetail({ search, backToFeed, preview }) {
  const navigate = useNavigate();
  const id = search.get("id");
  const member = usuarioActual();
  const loginUrl = "login.html?" + new URLSearchParams({ volver: "detalle.html?" + search });
  const back = new URLSearchParams(search);
  back.delete("id");
  back.delete("avistamiento");
  back.delete("pista");
  const sightingSearch = new URLSearchParams(search);
  sightingSearch.set("avistamiento", "1");
  const sightingLoginUrl = "login.html?" + new URLSearchParams({ volver: "detalle.html?" + sightingSearch });
  return <>
    <a className="detail-back" href={feedLink(back)} onClick={event => {
      if (backToFeed && plainClick(event)) {
        event.preventDefault();
        navigate(-1);
      }
    }}><span aria-hidden="true">← </span>Volver al listado</a>
    {/^[1-9]\d*$/.test(id || "") ? <PublicationRequest url={member ? "/api/user/publications/" + id : detailUrl(id)} load={member ? loadMemberDetail : undefined} preview={preview} fallback={<DetailSkeleton />}>
      {publication => <PublicationContent publication={publication} loginUrl={loginUrl}
        sightingLoginUrl={sightingLoginUrl} targetSighting={search.get("pista")} startSighting={search.get("avistamiento") === "1"} />}
    </PublicationRequest> : <p role="alert">El enlace de la publicación es inválido.</p>}
  </>;
}

