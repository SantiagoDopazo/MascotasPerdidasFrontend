import { similarPageLink } from "./similar-api.js";

function SimilarIcon() {
  return <svg className="similar-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m20 20-4.6-4.6" />
    <path d="M10.5 7.2l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" fill="currentColor" stroke="none" />
  </svg>;
}

// Botón destacado para abrir la búsqueda por parecido de un aviso.
export function SimilarLink({ id, title }) {
  return <a className="similar-link" href={similarPageLink(id)}
    aria-label={title ? "Ver mascotas similares a «" + title + "»" : undefined}>
    <SimilarIcon /><span>Ver similares</span>
  </a>;
}

// Llamado a la acción para el detalle del aviso.
export function SimilarCallout({ publication }) {
  const lost = publication.type === "LOST";
  return <div className="similar-callout">
    <div className="similar-callout-text">
      <p className="similar-callout-title">{lost ? "¿Alguien la encontró?" : "¿Es la mascota de alguien?"}</p>
      <p className="similar-callout-hint">Buscá por foto entre los avisos de mascotas {lost ? "encontradas" : "perdidas"} de la misma especie.</p>
    </div>
    <SimilarLink id={publication.id} />
  </div>;
}

