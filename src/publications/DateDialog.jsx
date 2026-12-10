import { lazy, Suspense } from "react";

import PickerDialog from "./PickerDialog.jsx";

const StartDateCalendar = lazy(() => import("./StartDateCalendar.jsx"));

export function localDateKey(date) {
  return [String(date.getFullYear()).padStart(4, "0"), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")].join("-");
}

export function Calendar({ selected, maxDate, onSelect }) {
  return <Suspense fallback={<p role="status">Cargando calendario…</p>}>
    <StartDateCalendar selected={selected} maxDate={maxDate} onSelect={onSelect} />
  </Suspense>;
}

export default function DateDialog({ dialog, open, title, selected, maxDate, onSelect, onClose }) {
  return <PickerDialog dialog={dialog} title={title} onClose={onClose}>
    {open && <Calendar selected={selected} maxDate={maxDate} onSelect={onSelect} />}
  </PickerDialog>;
}
