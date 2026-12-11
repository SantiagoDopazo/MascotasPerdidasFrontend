import { useState } from "react";
import { createRoot } from "react-dom/client";
import { QRCodeSVG } from "qrcode.react";
import "../shared/ui.js";
import PublicationRequest from "./PublicationRequest.jsx";
import { publicDetailLink } from "./navigation.js";
import { dateFormat, speciesNames } from "./presentation.js";
import { detailUrl } from "./public-api.js";
import "./poster.css";

function Poster({ publication }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const photo = publication.photos[photoIndex];
  const link = publicDetailLink(publication.id);
  const lost = publication.type === "LOST";
  const contacts = [...new Set([publication.contactPhone, publication.contactEmail, publication.contact].filter(Boolean))];

  return <>
    <div className="poster-actions">
      <a href={link}>Volver al aviso</a>
      <button type="button" className="btn" disabled={photo && !photoLoaded} onClick={() => window.print()}>
        {photo && !photoLoaded ? "Cargando foto…" : "Imprimir cartel"}
      </button>
    </div>
    <article className="pet-poster" aria-labelledby="poster-title">
      <header>
        <p className="poster-situation">{speciesNames[publication.species]} {lost ? "perdido" : "encontrado"}</p>
        <h1 id="poster-title">{publication.title}</h1>
      </header>
      {photo && <img className="poster-photo" src={photo.url} alt={"Foto de la mascota del aviso «" + publication.title + "»"}
        onLoad={() => setPhotoLoaded(true)} onError={() => setPhotoIndex(index => index + 1)} />}
      <div className="poster-facts">
        <p><strong>{publication.zone}</strong></p>
        <p>{lost ? "Se perdió el " : "Se encontró el "}<time dateTime={publication.date}>{dateFormat.format(new Date(publication.date))}</time></p>
      </div>
      <div className="poster-contact">
        <QRCodeSVG value={link} size={144} marginSize={4} level="M" aria-hidden="true" />
        <div>
          <p><strong>{lost ? "¿La viste?" : "¿La reconocés?"}</strong></p>
          <p>Escaneá el QR para ver el aviso y contactar a quien publicó.</p>
          <a href={link}>{link}</a>
          {contacts.map(contact => <p key={contact}>{contact}</p>)}
        </div>
      </div>
    </article>
  </>;
}

const id = new URLSearchParams(location.search).get("id");
const root = createRoot(document.getElementById("poster-page"));
root.render(/^[1-9]\d*$/.test(id || "")
  ? <PublicationRequest url={detailUrl(id)} fallback={<p role="status">Cargando cartel…</p>}>
      {publication => <Poster publication={publication} />}
    </PublicationRequest>
  : <p role="alert">El enlace de la publicación es inválido.</p>);

