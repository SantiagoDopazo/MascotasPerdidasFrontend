import { createTileMap } from "../map-tiles.js";

const initialCenter = { lat: -34.6037, lng: -58.438 };
const zoom = 12;

export async function openStreetMap(element, select, status, center) {
  const L = await import("leaflet");
  await import("leaflet/dist/leaflet.css");
  const map = createTileMap(L, element, () => {
    status.textContent = "Algunas partes del mapa no cargaron. Revisá tu conexión.";
  }).setView(center ?? initialCenter, center ? 15 : zoom);
  let marker;
  let zooming = false;
  let pendingView;
  function centerOnPlace() {
    if (!pendingView || zooming) return;
    const { center, level } = pendingView;
    pendingView = null;
    map.setView(center, level, { animate: false });
  }
  map.on("zoomstart", () => { zooming = true; });
  map.on("zoomend", () => {
    zooming = false;
    centerOnPlace();
  });
  function mark(point) {
    const { lat, lng } = point.wrap();
    if (marker) marker.setLatLng([lat, lng]);
    else marker = L.circleMarker([lat, lng], {
      radius: 9, color: "#fff", weight: 3, fillColor: "#00696d", fillOpacity: 1, interactive: false
    }).addTo(map);
    select(lat, lng);
  }
  map.on("click", event => mark(event.latlng));
  return {
    remove: () => map.remove(),
    markCenter: () => mark(pendingView?.center ?? map.getCenter()),
    goTo: (place) => {
      if (marker) { marker.remove(); marker = null; }
      pendingView = { center: L.latLng(place.latitude, place.longitude), level: place.kind === "ZONE" ? 15 : 12 };
      centerOnPlace();
    }
  };
}

async function googleMap(element, key, select) {
  const { setOptions, importLibrary } = await import("@googlemaps/js-api-loader");
  setOptions({ key, v: "weekly", language: "es", region: "AR" });
  const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([importLibrary("maps"), importLibrary("marker")]);
  const map = new Map(element, {
    center: initialCenter, zoom, gestureHandling: "greedy", mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
    streetViewControl: false, mapTypeControl: false, clickableIcons: false
  });
  const marker = new AdvancedMarkerElement({ map, title: "Lugar del hecho" });
  function mark(point) {
    if (!point) return;
    marker.position = point;
    select(point.lat(), point.lng());
  }
  map.addListener("click", event => mark(event.latLng));
  return {
    markCenter: () => mark(map.getCenter()),
    goTo: (place) => {
      marker.position = null;
      map.setCenter({ lat: place.latitude, lng: place.longitude });
      map.setZoom(place.kind === "ZONE" ? 15 : 12);
    }
  };
}

export async function initLocationPicker(onSelect, onReady) {
  const element = document.getElementById("location-map");
  const button = document.getElementById("map-center");
  const status = document.getElementById("map-status");
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const select = (latitude, longitude) => {
    onSelect({ latitude, longitude });
    status.textContent = "Ubicación marcada. Tocá otro punto para cambiarla.";
  };
  function ready(container, controls) {
    container.classList.remove("skeleton");
    container.setAttribute("aria-busy", "false");
    button.onclick = controls.markCenter;
    onReady(controls.goTo);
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
    const controls = await googleMap(element, key, select);
    if (!switching) ready(element, controls);
  } catch {
    await switchToFallback();
  }
}

