import { authenticated } from "../auth/session.js";

export async function listZones(signal) {
  const response = await fetch("/api/public/zones", { signal });
  if (!response.ok) throw new Error("No se pudieron cargar las zonas.");
  return response.json();
}

export function saveZone(id, values) {
  const url = id ? "/api/admin/zones/" + encodeURIComponent(id) : "/api/admin/zones";
  return authenticated(url, {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  }, {
    400: "Revisá el nombre y la jurisdicción.",
    403: "Necesitás permisos de administración para guardar zonas.",
    404: "La zona ya no está disponible. Recargá el catálogo.",
    409: "Ya existe una zona con ese nombre en esa jurisdicción.",
  });
}

