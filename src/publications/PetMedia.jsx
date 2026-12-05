import { useState } from "react";
import { speciesNames } from "./presentation.js";

export function Situation({ type }) {
  const lost = type === "LOST";
  return <span className={"badge " + (lost ? "badge-perdido" : "badge-encontrado")}>
    {lost ? "Perdido" : "Encontrado"}
  </span>;
}

export function PetPhoto({ url, title, species }) {
  const [failedUrl, setFailedUrl] = useState(null);
  if (!url || url === failedUrl) return <span role="img" aria-label={speciesNames[species]}>{species === "DOG" ? "🐶" : "🐱"}</span>;
  return <img src={url} alt={title} loading="lazy" onError={() => setFailedUrl(url)} />;
}

