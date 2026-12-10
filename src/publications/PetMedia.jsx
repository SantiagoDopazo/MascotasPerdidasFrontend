import { useState } from "react";
import { speciesNames } from "./presentation.js";

export function Situation({ type }) {
  const lost = type === "LOST";
  return <span className={"badge " + (lost ? "badge-perdido" : "badge-encontrado")}>
    {lost ? "Perdido" : "Encontrado"}
  </span>;
}

export function PhotoLoader() {
  return <span className="photo-loader" aria-hidden="true"><span /></span>;
}

function LoadingPhoto({ url, title, species, priority }) {
  const [state, setState] = useState("loading");
  if (state === "failed") return <SpeciesFallback species={species} />;

  async function reveal(event) {
    const image = event.currentTarget;
    try {
      await image.decode();
      setState("ready");
    } catch {
      setState("failed");
    }
  }

  return <span className="photo-frame" aria-busy={state === "loading"}>
    <img src={url} alt={title} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" onLoad={reveal}
      onError={() => setState("failed")} />
    {state === "loading" && <PhotoLoader />}
  </span>;
}

function SpeciesFallback({ species }) {
  return <span role="img" aria-label={speciesNames[species]}>{species === "DOG" ? "🐶" : "🐱"}</span>;
}

export function PetPhoto({ url, title, species, priority = false }) {
  return url ? <LoadingPhoto key={url} url={url} title={title} species={species} priority={priority} />
    : <SpeciesFallback species={species} />;
}

