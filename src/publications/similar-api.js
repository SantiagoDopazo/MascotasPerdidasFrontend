import { detailUrl } from "./public-api.js";

// Contrato con el backend: GET /api/public/publications/{id}/similar
// devuelve los avisos activos cuyas fotos más se parecen a las del aviso,
// ordenados de la más parecida a la menos parecida.
export function similarUrl(id) {
  return detailUrl(id) + "/similar";
}

export function similarPageLink(id) {
  return "/similares.html?" + new URLSearchParams({ id });
}

// La IA compara con la similitud del coseno normalizada entre 0 y 1.
// Si el backend envía la distancia de pgvector (0 a 2), se convierte.
function similarityOf(item) {
  if (Number.isFinite(item.similarity)) return Math.min(1, Math.max(0, item.similarity));
  if (Number.isFinite(item.distance)) return Math.min(1, Math.max(0, 1 - item.distance / 2));
  return null;
}

export function rankSimilar(items, referenceId) {
  return items
    .filter(item => String(item.id) !== String(referenceId))
    .map(item => ({ ...item, similarity: similarityOf(item) }))
    .sort((a, b) => (b.similarity ?? -1) - (a.similarity ?? -1))
    .map((item, index) => ({ ...item, rank: index + 1 }));
}

export async function loadSimilar(url, signal) {
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (response.status === 404 || response.status === 501) {
    throw new Error("La búsqueda por parecido todavía no está disponible. Probá de nuevo más tarde.");
  }
  if (!response.ok) throw new Error("No pudimos buscar mascotas parecidas. Volvé a intentar en unos minutos.");
  return response.json();
}

export function similarityLevel(value) {
  if (value >= 0.9) return { label: "Muy parecida", tone: "high" };
  if (value >= 0.75) return { label: "Parecida", tone: "medium" };
  return { label: "Poco parecida", tone: "low" };
}
