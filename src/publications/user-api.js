import { authenticated } from "../auth/session.js";

function requestPublication(suffix, options) {
  return authenticated("/api/user/publications" + suffix, options, {
    400: "Revisá los datos y el formato de las fotos.",
    413: "Las fotos superan el tamaño permitido."
  });
}

export function obtenerMisPublicaciones(page = 0) {
  return requestPublication("?page=" + page);
}

export function closePublication(id) {
  return requestPublication("/" + encodeURIComponent(id) + "/close", { method: "POST" });
}

export function crearPublicacion(publication, photos) {
  const body = new FormData();
  body.append("publication", new Blob([JSON.stringify(publication)], { type: "application/json" }));
  photos.forEach((photo, i) => body.append("photos", photo, "foto-" + (i + 1) + ".jpg"));
  return requestPublication("", { method: "POST", body });
}

