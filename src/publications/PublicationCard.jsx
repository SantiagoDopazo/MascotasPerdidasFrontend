import OwnerPhoto from "../profile/OwnerPhoto.jsx";
import { Link } from "react-router-dom";
import { PetPhoto, Situation } from "./PetMedia.jsx";
import { dateFormat, speciesNames } from "./presentation.js";
import { SimilarLink } from "./SimilarLink.jsx";
import { canCompare } from "./similar-api.js";

export default function PublicationCard({ publication, search, children }) {
  const { id, photos, type, species, title, zone, date, description, author, createdAt, status } = publication;
  const params = new URLSearchParams(search);
  params.set("id", id);
  const url = "/detalle.html?" + params;
  const active = (!status || status === "ACTIVE") && publication.moderationStatus !== "WITHDRAWN";
  const cover = photos[0];
  const privateCover = status && !active && cover?.url?.startsWith("/api/public/photos/");
  const moderationLabels = {
    PENDING: "Reportada · en revisión",
    WITHDRAWN: "Reportada · retirada del listado",
    REVIEWED: "Reportada · reporte aceptado"
  };
  const stages = { ACTIVE: "Activa", CLOSED: "Cerrada", CANCELLED: "Cancelada" };
  let heading = title;
  if (active) {
    heading = search ? <Link to={url} state={{ fromFeed: true, preview: publication }}>{title}</Link>
      : <a href={url}>{title}</a>;
  }
  return <article className="pet-card">
    <div className="pet-photo card-cover">
      {privateCover ? <OwnerPhoto key={cover.id} publication={publication} photo={cover} />
        : <PetPhoto url={cover?.url} title={title} species={species} />}
      <Situation type={type} />
      {active && photos.length > 1 && <span className="cover-count">{photos.length} fotos</span>}
    </div>
    <div className="pet-info">
      <h3>{heading}</h3>
      <p className="pet-zona">{[speciesNames[species], zone].filter(Boolean).join(" · ")}</p>
      {description && <p className="pet-desc">{description}</p>}
      <p className="pet-fecha">{type === "LOST" ? "Se perdió el " : "Se encontró el "}<time dateTime={date}>{dateFormat.format(new Date(date))}</time></p>
      <p className="pet-byline">Publicado por {author.username} el <time dateTime={createdAt}>
        {dateFormat.format(new Date(createdAt.slice(0, 10)))}</time></p>
      {status && <p className="pet-fecha">Publicación {stages[status]?.toLowerCase()}</p>}
      {moderationLabels[publication.moderationStatus] && <p className="pet-moderation">{moderationLabels[publication.moderationStatus]}</p>}
      {active && canCompare(photos) && <SimilarLink id={id} title={title} />}
      {children}
    </div>
  </article>;
}

