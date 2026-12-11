import { authenticated } from "../auth/session.js";

function requestPublication(suffix, options) {
  return authenticated("/api/user/publications" + suffix, options, {
    400: "Revisá los datos y el formato de las fotos.",
    422: "La zona ya no coincide con el punto. Volvé a marcar el lugar en el mapa.",
    413: "Las fotos superan el tamaño permitido."
  });
}

export function obtenerMisPublicaciones(page = 0) {
  return requestPublication("?page=" + page);
}

export function closePublication(id, outcome) {
  return requestPublication("/" + encodeURIComponent(id) + "/close", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ outcome })
  });
}

export function loadPublicationEdit(id, signal) {
  return requestPublication("/" + encodeURIComponent(id) + "/edit", { signal });
}

export function updatePublication(id, publication, photos) {
  return requestPublication("/" + encodeURIComponent(id), { method: "PUT", body: publicationBody(publication, photos) });
}

function publicationBody(publication, photos) {
  const body = new FormData();
  body.append("publication", new Blob([JSON.stringify(publication)], { type: "application/json" }));
  photos.forEach((photo, i) => body.append("photos", photo, "foto-" + (i + 1) + ".jpg"));
  return body;
}

export function crearPublicacion(publication, photos) {
  return requestPublication("", { method: "POST", body: publicationBody(publication, photos) });
}


export function createComment(id, text) {
  return authenticated("/api/user/publications/" + encodeURIComponent(id) + "/comments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  }, { 400: "Revisá el texto del comentario antes de publicarlo." });
}
