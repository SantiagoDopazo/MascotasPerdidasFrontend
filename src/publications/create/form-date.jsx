import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import DateDialog, { localDateKey } from "../DateDialog.jsx";

const format = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" });

function PublicationDate({ max, onSelect }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState();
  return <>
    <button ref={trigger} type="button" id="fecha" name="fecha" className="publication-date"
      aria-haspopup="dialog" aria-describedby="error-fecha" aria-labelledby="fecha-label fecha-value"
      value={day ? localDateKey(day) : ""} onClick={() => { dialog.current.showModal(); setOpen(true); }}>
      <span id="fecha-value">{day ? format.format(day) : "Elegí una fecha"}</span>
    </button>
    <DateDialog dialog={dialog} open={open} title="Elegí la fecha del hecho" selected={day}
      maxDate={new Date(max + "T12:00:00")} onSelect={value => {
        setDay(value);
        onSelect();
        dialog.current.close();
      }} onClose={() => { setOpen(false); trigger.current.focus(); }} />
  </>;
}

export function mountPublicationDate(element, max, onSelect) {
  createRoot(element).render(<PublicationDate max={max} onSelect={onSelect} />);
}

