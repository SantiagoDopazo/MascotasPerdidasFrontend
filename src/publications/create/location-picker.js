import { addMapTiles } from "../map-tiles.js";

const initialCenter = { lat: -34.6037, lng: -58.438 };
const zoom = 12;

async function openStreetMap(element, select, status) {
  const L = await import("leaflet");
  await import("leaflet/dist/leaflet.css");
  const map = L.map(element, { scrollWheelZoom: false }).setView(initialCenter, zoom);
  addMapTiles(L, map, () => { status.textContent = "Algunas partes del mapa no cargaron. Revisá tu conexión."; });
  let marker;
  function mark(point) {
    const { lat, lng } = point.wrap();
    if (marker) marker.setLatLng([lat, lng]);
    else marker = L.circleMarker([lat, lng], {
      radius: 9, color: "#fff", weight: 3, fillColor: "#00696d", fillOpacity: 1, interactive: false
    }).addTo(map);
    select(lat, lng);
  }
  map.on("click", event => mark(event.latlng));
  return () => mark(map.getCenter());
}

async function googleMap(element, key, select) {
  const { setOptions, importLibrary } = await import("@googlemaps/js-api-loader");
  setOptions({ key, v: "weekly", language: "es", region: "AR" });
  const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([importLibrary("maps"), importLibrary("marker")]);
  const map = new Map(element, {
    center: initialCenter, zoom, mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
    streetViewControl: false, mapTypeControl: false, clickableIcons: false
  });
  const marker = new AdvancedMarkerElement({ map, title: "Lugar del hecho" });
  function mark(point) {
    if (!point) return;
    marker.position = point;
    select(point.lat(), point.lng());
  }
  map.addListener("click", event => mark(event.latLng));
  return () => mark(map.getCenter());
}

export async function initLocationPicker(onSelect) {
  const element = document.getElementById("location-map");
  const button = document.getElementById("map-center");
  const status = document.getElementById("map-status");
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const select = (latitude, longitude) => {
    onSelect({ latitude, longitude });
    status.textContent = "Ubicación marcada. Tocá otro punto para cambiarla.";
  };
  function ready(container, markCenter) {
    container.classList.remove("skeleton");
    container.setAttribute("aria-busy", "false");
    button.onclick = markCenter;
    button.disabled = false;
    status.textContent = "Elegí el lugar donde se perdió o apareció la mascota.";
  }
  async function fallback() {
    window.gm_authFailure = undefined;
    const container = element.cloneNode(false);
    container.classList.add("skeleton");
    container.setAttribute("aria-busy", "true");
    element.replaceWith(container);
    try {
      ready(container, await openStreetMap(container, select, status));
    } catch {
      container.classList.remove("skeleton");
      container.setAttribute("aria-busy", "false");
      status.textContent = "No se pudo cargar el mapa. Revisá la conexión y recargá la página.";
    }
  }
  if (!key) return fallback();
  // Google puede avisar que rechazó la clave incluso después de crear el mapa.
  let switching = false;
  const switchToFallback = () => {
    if (switching) return;
    switching = true;
    return fallback();
  };
  window.gm_authFailure = switchToFallback;
  try {
    const markCenter = await googleMap(element, key, select);
    if (!switching) ready(element, markCenter);
  } catch {
    await switchToFallback();
  }
}

