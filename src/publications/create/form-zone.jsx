import { createRoot } from "react-dom/client";
import { useState } from "react";
import ZonePicker from "../ZonePicker.jsx";

function MapSearch({ initialText, goTo }) {
  const [id, setId] = useState("");
  return <ZonePicker id="zona" selectedId={id} initialText={initialText} mapSearch
    onSelect={(value, place) => {
      setId(value);
      if (place) goTo(place);
    }} />;
}

export function mountFormZone(element, initialText, onReady) {
  const root = createRoot(element);
  const status = document.getElementById("resolved-location");
  const choice = document.getElementById("locality-choice");
  const select = document.getElementById("locality");
  const retry = document.getElementById("retry-location");
  let currentRequest;
  let currentPoint;

  function show(result) {
    const single = result.exact && result.zones.length === 1;
    const options = result.zones.map(zone => new Option(zone.name, zone.id));
    if (!single) {
      options.unshift(new Option(result.exact ? "Elegí el barrio" : "No sé la localidad", ""));
    }
    select.replaceChildren(...options);
    select.required = result.exact && !single;
    choice.hidden = single || !result.zones.length;
    if (single) status.textContent = "Barrio del punto marcado: " + result.zones[0].name + ", " + result.area + ".";
    else if (result.exact) status.textContent = "El punto está en un límite compartido. Elegí el barrio que corresponde.";
    else if (result.area) status.textContent = "Zona del punto marcado: " + result.area + ".";
    else status.textContent = "Podés publicar con el punto marcado. La zona quedará sin identificar.";
    onReady(true);
  }

  async function update(point) {
    currentRequest?.abort();
    currentPoint = point;
    select.replaceChildren();
    select.required = false;
    choice.hidden = true;
    retry.hidden = true;
    onReady(false);
    if (!point) {
      status.textContent = "Marcá el lugar del hecho en esta parte del mapa.";
      return;
    }
    const request = new AbortController();
    currentRequest = request;
    status.textContent = "Identificando la zona…";
    try {
      const url = "/api/public/zones/resolve?" + new URLSearchParams(point);
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!request.signal.aborted) show(result);
    } catch {
      if (request.signal.aborted) return;
      status.textContent = "No se pudo consultar la zona. Conservamos el punto marcado.";
      retry.hidden = false;
    }
  }
  retry.onclick = () => update(currentPoint);
  return {
    update,
    enableSearch: goTo => root.render(<MapSearch initialText={initialText} goTo={goTo} />)
  };
}
