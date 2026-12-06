const endpoint = "/api/public/publications";

export function listUrl(filters, page) {
  const params = new URLSearchParams({ page: String(page), size: "12" });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  return endpoint + "?" + params;
}

export function detailUrl(id) {
  return endpoint + "/" + encodeURIComponent(id);
}

export async function readPublicationData(url, signal) {
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!response.ok) {
    if (response.status === 404) {
      const error = new Error("Esta publicación ya no está disponible.");
      error.status = response.status;
      throw error;
    }
    throw new Error("No se pudo consultar el servidor de Mascotas Perdidas.");
  }
  return response.json();
}

