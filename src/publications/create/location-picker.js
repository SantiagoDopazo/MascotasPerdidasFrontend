import { createTileMap } from "../map-tiles.js";

const initialCenter = { lat: -34.6037, lng: -58.438 };
const zoom = 12;

async function openStreetMap(element, select, status, center) {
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

async function googleMap(element, key, select, center) {
  const { setOptions, importLibrary } = await import("@googlemaps/js-api-loader");
  setOptions({ key, v: "weekly", language: "es", region: "AR" });
  const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([importLibrary("maps"), importLibrary("marker")]);
  const map = new Map(element, {
    center: center ?? initialCenter, zoom: center ? 15 : zoom, gestureHandling: "greedy", mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
    streetViewControl: false, mapTypeControl: false, clickableIcons: false
  });
  const marker = new AdvancedMarkerElement({ map, title: "Lugar del hecho" });
  function mark(point) {
    if (!point) return;
    marker.position = point;
    select(point.lat(), point.lng());
  }
  const click = map.addListener("click", event => mark(event.latLng));
  return {
    remove: () => { click.remove(); marker.map = null; },
    markCenter: () => mark(map.getCenter()),
    goTo: (place) => {
      marker.position = null;
      map.setCenter({ lat: place.latitude, lng: place.longitude });
      map.setZoom(place.kind === "ZONE" ? 15 : 12);
    }
  };
}

export function initLocationPicker(host, status, center, select, ready) {
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  let active = true;
  let version = 0;
  let controls;
  function element() {
    const map = document.createElement("div");
    map.className = "location-map skeleton";
    map.id = host.dataset.mapId;
    map.setAttribute("role", "region");
    map.setAttribute("aria-labelledby", host.getAttribute("aria-labelledby"));
    map.setAttribute("aria-describedby", host.getAttribute("aria-describedby"));
    map.setAttribute("aria-busy", "true");
    host.replaceChildren(map);
    return map;
  }
  async function load(google) {
    const current = ++version;
    controls?.remove();
    controls = null;
    ready(null);
    const map = element();
    try {
      const picker = google ? await googleMap(map, key, select, center)
        : await openStreetMap(map, select, status, center);
      if (!active || current !== version) return picker.remove();
      controls = picker;
      ready(picker);
      status.textContent = "";
    } catch {
      if (!active || current !== version) return;
      if (google) return fallback();
      status.textContent = "No se pudo cargar el mapa. Revisá la conexión y recargá la página.";
    } finally {
      map.classList.remove("skeleton");
      map.setAttribute("aria-busy", "false");
    }
  }
  const previous = window.gm_authFailure;
  function fallback() {
    if (!active || window.gm_authFailure !== fallback) return;
    window.gm_authFailure = previous;
    load(false);
  }
  if (key) window.gm_authFailure = fallback;
  load(Boolean(key));
  return () => {
    active = false;
    if (window.gm_authFailure === fallback) window.gm_authFailure = previous;
    controls?.remove();
    host.replaceChildren();
  };
}
