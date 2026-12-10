import { DetailSkeleton } from "./PublicationSkeletons.jsx";
import { useNavigate } from "react-router-dom";
import { Situation } from "./PetMedia.jsx";
import SharePublication from "./SharePublication.jsx";
import PublicationComments from "./PublicationComments.jsx";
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
  return <><dt>Contacto</dt><dd className="publication-contact">
    {link ? <a href={link.href}>{link.label} · {contact}</a> : contact}
  </dd></>;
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
    <a className="btn btn-outline" href={feedLink(back)} onClick={event => {
      if (backToFeed && plainClick(event)) {
        event.preventDefault();
        navigate(-1);
      }
    }}>Volver al listado</a>
    {/^[1-9]\d*$/.test(id || "") ? <PublicationRequest url={member ? "/api/user/publications/" + id : detailUrl(id)} load={member ? loadMemberDetail : undefined} preview={preview} fallback={<DetailSkeleton />}>{p => <article className="panel publication-detail">
      <PhotoGallery photos={p.photos} title={p.title} species={p.species} />
      <div className="publication-facts">
        <Situation type={p.type} />
        <h1 id="detail-title">{p.title}</h1>
        <p>{p.description}</p>
        <dl>
          <dt>Especie</dt><dd>{speciesNames[p.species]}</dd>
          <dt>Zona</dt><dd>{p.zone}</dd>
          {Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && <>
            <dt>Ubicación del hecho</dt>
            <dd><a href={"https://www.google.com/maps/search/?" + new URLSearchParams({
              api: "1", query: p.latitude + "," + p.longitude
            })} target="_blank" rel="noopener noreferrer">Ver punto en Google Maps</a></dd>
          </>}
          <dt>Fecha del hecho</dt><dd><time dateTime={p.date}>{dateFormat.format(new Date(p.date))}</time></dd>
          <dt>Publicado por</dt><dd>{p.author.username}</dd>
          {p.contact && <PublicationContact contact={p.contact} />}
          {p.size && <><dt>Tamaño</dt><dd>{sizeNames[p.size]}</dd></>}
          {p.colors && <><dt>Colores</dt><dd>{p.colors}</dd></>}
          {p.distinctiveMarks && <><dt>Señas particulares</dt><dd>{p.distinctiveMarks}</dd></>}
        </dl>
        <ContactAuthor key={id} publication={p} />
        <SharePublication publication={p} />
      </div>
      <PublicationComments id={id} />
    </article>}</PublicationRequest> : <p role="alert">El enlace de la publicación es inválido.</p>}
  </>;
}

