import { useEffect, useState } from "react";
import { authenticated } from "../auth/session.js";
import { PetPhoto, PhotoLoader } from "../publications/PetMedia.jsx";

export default function OwnerPhoto({ publication, photo }) {
  const [src, setSrc] = useState(undefined);
  useEffect(() => {
    const controller = new AbortController();
    let url;
    authenticated("/api/user/publications/" + publication.id + "/photos/" + photo.id, { signal: controller.signal })
      .then(blob => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => { if (!controller.signal.aborted) setSrc(null); });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [publication.id, photo.id]);
  if (src === undefined) return <PhotoLoader />;
  return <PetPhoto url={src} title={publication.title} species={publication.species} />;
}
