import ContactAuthor from "../chat/ContactAuthor.jsx";
import { PetPhoto } from "./PetMedia.jsx";
import PublicationRequest from "./PublicationRequest.jsx";
import { detailUrl } from "./public-api.js";
import { dateFormat, speciesNames } from "./presentation.js";

const kmFormat = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

function explanation(match) {
  const distance = match.distanceMeters < 1000 ? match.distanceMeters + " m"
    : kmFormat.format(match.distanceMeters / 1000) + " km";
  const timing = match.daysApart === 0 ? "el mismo día"
    : match.daysApart + (match.daysApart === 1 ? " día " : " días ") + (match.type === "FOUND" ? "después" : "antes");
  const event = match.type === "FOUND" ? "hallazgo" : "pérdida";
  return speciesNames[match.species] + " · A " + distance + " · " + event + " " + timing;
}

export default function PublicationMatches({ publication, loginUrl }) {
  const url = detailUrl(publication.id) + "/matches";
  return <section className="publication-matches" aria-labelledby="matches-title">
    <h2 id="matches-title">Posibles coincidencias</h2>
    <p>{publication.type === "LOST" ? "Hallazgos" : "Pérdidas"} de la misma especie en un radio de 10 km, con fechas compatibles.</p>
    <PublicationRequest key={url} url={url} fallback={<p role="status">Buscando coincidencias…</p>}>
      {items => items.length ? <ul className="match-list">{items.map(item => <li key={item.id}>
        <div className="match-photo"><PetPhoto url={item.coverUrl} title="" species={item.species} /></div>
        <div>
          <h3><a href={"detalle.html?id=" + encodeURIComponent(item.id)}>{item.title}</a></h3>
          <p>{explanation(item)}</p>
          <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time>
          <ContactAuthor publication={item} loginUrl={loginUrl} />
        </div>
      </li>)}</ul> : <p>Todavía no encontramos otro aviso que coincida.</p>}
    </PublicationRequest>
  </section>;
}
