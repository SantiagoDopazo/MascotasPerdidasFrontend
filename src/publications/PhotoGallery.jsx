import { useState } from "react";
import { PetPhoto } from "./PetMedia.jsx";

export default function PhotoGallery({ photos, title, species }) {
  const [selectedId, setSelectedId] = useState(null);
  const index = Math.max(0, photos.findIndex(photo => photo.id === selectedId));
  const selected = photos[index];
  if (!selected) return null;

  return <figure className="photo-gallery">
    {photos.length > 1 && <figcaption>Foto {index + 1} de {photos.length}</figcaption>}
    <div className="gallery-stage">
      <PetPhoto url={selected.url} title={title + " · Foto " + (index + 1)} species={species} priority />
    </div>
    {photos.length > 1 && <div className="gallery-strip" role="group" aria-label="Elegir foto">
      {photos.map((photo, position) => <button key={photo.id} type="button"
        aria-label={`Ver foto ${position + 1} de ${photos.length}`}
        aria-pressed={selected.id === photo.id} onClick={() => setSelectedId(photo.id)}>
        <PetPhoto url={photo.url} title="" species={species} />
      </button>)}
    </div>}
  </figure>;
}

