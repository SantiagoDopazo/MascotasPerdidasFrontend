import { DetailSkeleton } from "./PublicationSkeletons.jsx";
import { useNavigate } from "react-router-dom";
import { Situation } from "./PetMedia.jsx";
import SharePublication from "./SharePublication.jsx";
import PublicationComments from "./PublicationComments.jsx";
import ReportPublication from "../reports/ReportPublication.jsx";
import ContactAuthor from "../chat/ContactAuthor.jsx";
import { contactLink } from "./contact.js";
import PhotoGallery from "./PhotoGallery.jsx";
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

export default function PublicationDetail({ search, backToFeed, preview }) {
  const navigate = useNavigate();
  const id = search.get("id");
  const member = usuarioActual();
  const back = new URLSearchParams(search);
  back.delete("id");
  return <>
    <a className="detail-back" href={feedLink(back)} onClick={event => {
      if (backToFeed && plainClick(event)) {
        event.preventDefault();
        navigate(-1);
      }
    }}><span aria-hidden="true">← </span>Volver al listado</a>
    {/^[1-9]\d*$/.test(id || "") ? <PublicationRequest url={member ? "/api/user/publications/" + id : detailUrl(id)} load={member ? loadMemberDetail : undefined} preview={preview} fallback={<DetailSkeleton />}>{p => <article className="panel publication-detail">
      <header className="detail-heading">
        <Situation type={p.type} />
        <h1 id="detail-title">{p.title}</h1>
        <p>{p.zone} · <time dateTime={p.date}>{dateFormat.format(new Date(p.date))}</time></p>
        {Number.isFinite(p.latitude) && Number.isFinite(p.longitude) &&
          <a href={"https://www.google.com/maps/search/?" + new URLSearchParams({
            api: "1", query: p.latitude + "," + p.longitude
          })} target="_blank" rel="noopener noreferrer">Ver ubicación en el mapa</a>}
      </header>
      <PhotoGallery photos={p.photos} title={p.title} species={p.species} />
      <div className="publication-facts">
        <section className="pet-description">
          <h2>Descripción</h2>
          <p>{p.description}</p>
          <dl className="pet-traits">
            <div><dt>Tipo de animal</dt><dd>{speciesNames[p.species]}</dd></div>
            {p.size && <div><dt>Tamaño</dt><dd>{sizeNames[p.size]}</dd></div>}
            {p.colors && <div><dt>Colores</dt><dd>{p.colors}</dd></div>}
            {p.distinctiveMarks && <div><dt>Señas particulares</dt><dd>{p.distinctiveMarks}</dd></div>}
          </dl>
        </section>
        <div className="detail-contact">
          <p>Publicado por <strong>{p.author.username}</strong></p>
          {p.contactPhone && <PublicationContact contact={p.contactPhone} />}
          {p.contactEmail && <PublicationContact contact={p.contactEmail} />}
          {p.contact && <PublicationContact contact={p.contact} />}
          <ContactAuthor key={id} publication={p} />
          <SharePublication publication={p} />
          <ReportPublication key={id} id={id} />
        </div>
      </div>
      <PublicationComments id={id} />
    </article>}</PublicationRequest> : <p role="alert">El enlace de la publicación es inválido.</p>}
  </>;
}

