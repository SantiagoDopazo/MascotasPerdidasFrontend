export function feedLink(params) {
  const query = params.toString();
  return "/publicaciones.html" + (query ? "?" + query : "") + "#publicaciones";
}

export function plainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

