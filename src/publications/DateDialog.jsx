import { lazy, Suspense, useId } from "react";

const StartDateCalendar = lazy(() => import("./StartDateCalendar.jsx"));

export function localDateKey(date) {
  return [String(date.getFullYear()).padStart(4, "0"), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")].join("-");
}

export default function DateDialog({ dialog, open, title, selected, maxDate, onSelect, onClose }) {
  const titleId = useId();
  return <dialog ref={dialog} className="date-dialog" aria-labelledby={titleId}
      onClose={onClose}>
      <h2 id={titleId}>{title}</h2>
      {open && <Suspense fallback={<p role="status">Cargando calendario…</p>}>
        <StartDateCalendar selected={selected} maxDate={maxDate} onSelect={onSelect} />
      </Suspense>}
      <button className="btn btn-outline" type="button" onClick={() => dialog.current.close()}>Cancelar</button>
    </dialog>;
}

