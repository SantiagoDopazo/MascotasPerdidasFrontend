export function createTileMap(L, element, onError) {
  const map = L.map(element, {
    scrollWheelZoom: true,
    zoomAnimation: !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  });
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  tiles.on("tileerror", onError);
  tiles.addTo(map);
  return map;
}

