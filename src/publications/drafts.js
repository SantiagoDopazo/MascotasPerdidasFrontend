// Los avisos de la versión local pertenecen al navegador que los creó.
export function borradoresDe(email) {
  const leer = clave => JSON.parse(localStorage.getItem(clave) || "[]");
  const autor = leer("usuarios").find(u => u.email?.toLowerCase() === email.toLowerCase());
  if (!autor) return [];
  return leer("publicaciones").filter(p => p.autorId === autor.id && !/^p[1-5]$/.test(p.id)
    && !localStorage.getItem("mascotas.publicado." + p.id));
}

export function marcarPublicado(id, publicationId) {
  localStorage.setItem("mascotas.publicado." + id, String(publicationId));
}

