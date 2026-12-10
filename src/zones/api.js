import { authenticated } from "../auth/session.js";

export async function listPlaces(signal) {
  const response = await fetch("/api/public/places", { signal });
  if (!response.ok) throw new Error("No se pudieron cargar las zonas.");
  return response.json();
}

const catalog = "/api/admin/territories";

export function listBranch(parentId, signal) {
  const query = parentId ? "?" + new URLSearchParams({ parentId }) : "";
  return authenticated(catalog + "/branch" + query, { signal }, { 404: "La ubicación ya no está disponible." });
}

export function listTerritories(signal) {
  return authenticated(catalog, { signal });
}

export function saveTerritory(id, values) {
  return authenticated(id ? catalog + "/" + encodeURIComponent(id) : catalog, {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  }, {
    400: "Revisá el nombre y el nivel del lugar que elegiste.",
    403: "Necesitás permisos de administración para guardar.",
    404: "El lugar ya no está disponible. Recargá el catálogo.",
    409: "Ya existe un lugar con ese nombre en el mismo nivel y jurisdicción.",
  });
}
