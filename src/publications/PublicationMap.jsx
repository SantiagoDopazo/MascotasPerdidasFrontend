import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { createTileMap } from "./map-tiles.js";
import { PetPhoto } from "./PetMedia.jsx";

export default function PublicationMap({ items, search, radiusKm, latitude, longitude }) {
  const container = useRef(null);
  const [popup, setPopup] = useState(null);
  const [warning, setWarning] = useState("");

  useEffect(() => {
    const groups = new Map();
    for (const item of items) {
      if (!Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) continue;
      const key = item.latitude + "," + item.longitude;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    if (!groups.size) {
      setWarning("Estos avisos todavía no tienen ubicación disponible.");
      return;
    }
    const map = createTileMap(L, container.current,
      () => setWarning("Algunas partes del mapa no cargaron. Podés ver los avisos en Lista."));
    const points = [];
    for (const group of groups.values()) {
      const first = group[0];
      const point = [first.latitude, first.longitude];
      points.push(point);
      const title = group.length > 1 ? group.length + " avisos en este punto" : first.title;
      const marker = L.marker(point, {
        title, alt: title,
        icon: L.divIcon({ className: "feed-pin", iconSize: [30, 30], html: group.length > 1 ? String(group.length) : "●" })
      }).addTo(map);
      const node = document.createElement("div");
      marker.bindPopup(node, { minWidth: 160, maxWidth: 260 });
      marker.on("popupopen", () => setPopup({ node, group, marker }));
      marker.on("popupclose", () => setPopup(null));
    }
    const bounds = L.latLngBounds(points);
    const center = radiusKm ? L.latLng(Number(latitude), Number(longitude)) : null;
    if (center) bounds.extend(center.toBounds(Number(radiusKm) * 2000));
    map.fitBounds(bounds, { padding: [25, 25], maxZoom: 15 });
    if (center) {
      L.circle(center, {
        radius: Number(radiusKm) * 1000, color: "#00696d", weight: 2, fillOpacity: 0.05, interactive: false
      }).addTo(map);
    }
    return () => { map.remove(); };
  }, [items, radiusKm, latitude, longitude]);

  useEffect(() => { popup?.marker.getPopup()?.update(); }, [popup]);

  return <>
    <div className="feed-map" ref={container} role="region" aria-label={radiusKm ? "Mapa de todos los avisos dentro del radio" : "Mapa de avisos de esta página"} />
    {warning && <p role="status">{warning}</p>}
    {popup && createPortal(<div className="map-preview">{popup.group.map(p => {
      const params = new URLSearchParams(search);
      params.set("id", p.id);
      return <Link key={p.id} to={"/detalle.html?" + params} state={{ fromFeed: true, preview: p.photos ? p : undefined }}>
        <PetPhoto url={p.coverUrl ?? p.photos?.[0]?.url} title="" species={p.species} />
        <span>{p.title} · {p.type === "LOST" ? "Perdido" : "Encontrado"}</span>
      </Link>;
    })}</div>, popup.node)}
  </>;
}

