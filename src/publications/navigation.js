export function feedLink(params) {
  const query = params.toString();
  return "/publicaciones.html" + (query ? "?" + query : "") + "#publicaciones";
}

export function plainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function publicDetailLink(id) {
  const url = new URL("/detalle.html", window.location.origin);
  url.searchParams.set("id", id);
  return url.href;
}

