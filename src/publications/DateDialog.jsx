import { useEffect, useState } from "react";

import PickerDialog from "./PickerDialog.jsx";

// Descargamos el calendario al abrir el formulario o los filtros, no al visitar el listado.
let calendarRequest;
let loadedCalendar;
export function prepareCalendar() {
  calendarRequest ??= import("./StartDateCalendar.jsx").then(module => {
    loadedCalendar = module;
    return module;
  }).catch(() => {
    calendarRequest = null;
    return null;
  });
  return calendarRequest;
}

export function localDateKey(date) {
  return [String(date.getFullYear()).padStart(4, "0"), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")].join("-");
}

export function Calendar({ selected, maxDate, onSelect }) {
  const [module, setModule] = useState(loadedCalendar);
  useEffect(() => {
    if (module === undefined) prepareCalendar().then(setModule);
  }, [module]);

  if (module === undefined) return <p role="status">Cargando calendario…</p>;
  if (!module) return <div role="alert">
    <p>No se pudo cargar el calendario.</p>
    <button type="button" className="btn" onClick={() => setModule(undefined)}>Reintentar</button>
  </div>;
  const StartDateCalendar = module.default;
  return <StartDateCalendar selected={selected} maxDate={maxDate} onSelect={onSelect} />;
}

export default function DateDialog({ dialog, open, title, selected, maxDate, onSelect, onClose }) {
  return <PickerDialog dialog={dialog} title={title} onClose={onClose}>
    {open && <Calendar selected={selected} maxDate={maxDate} onSelect={onSelect} />}
  </PickerDialog>;
}

