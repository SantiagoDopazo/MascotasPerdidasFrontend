import { PhotoLoader } from "./PetMedia.jsx";

function Loading({ label, children }) {
  return <div role="status">
    <span className="visually-hidden">{label}</span>
    <div aria-hidden="true">{children}</div>
  </div>;
}

function TextLines() {
  return <div className="skeleton-lines">
    <span className="skeleton skeleton-heading" />
    <span className="skeleton" />
    <span className="skeleton skeleton-short" />
  </div>;
}

export function CardSkeletons({ compact = false }) {
  return <Loading label="Cargando publicaciones…">
    <div className={compact ? "pets-grid pets-grid-sm" : "pets-grid"}>
      {[0, 1, 2].map(index => <div className="pet-card skeleton-card" key={index}>
        <div className="card-cover photo-placeholder"><PhotoLoader /></div>
        <div className="pet-info"><TextLines /></div>
      </div>)}
    </div>
  </Loading>;
}

export function DetailSkeleton() {
  return <Loading label="Cargando el detalle de la publicación…">
    <div className="panel publication-detail">
      <div className="photo-gallery"><div className="gallery-stage photo-placeholder"><PhotoLoader /></div></div>
      <TextLines />
    </div>
  </Loading>;
}

export function MapSkeleton() {
  return <Loading label="Cargando el mapa de publicaciones…">
    <div className="feed-map skeleton" />
  </Loading>;
}

