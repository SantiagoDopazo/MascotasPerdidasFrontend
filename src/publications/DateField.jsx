import { useRef, useState } from "react";
import "./date-field.css";
import DateDialog, { localDateKey } from "./DateDialog.jsx";

const format = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" });

export default function DateField({ id, max, title, describedBy, buttonRef, onSelect }) {
  const dialog = useRef(null);
  const internalRef = useRef(null);
  const trigger = buttonRef ?? internalRef;
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState();
  return <>
    <button ref={trigger} type="button" id={id} name={id} className="publication-date"
      aria-haspopup="dialog" aria-describedby={describedBy} aria-labelledby={id + "-label " + id + "-value"}
      value={day ? localDateKey(day) : ""} onClick={() => { dialog.current.showModal(); setOpen(true); }}>
      <span id={id + "-value"}>{day ? format.format(day) : "Elegí una fecha"}</span>
    </button>
    <DateDialog dialog={dialog} open={open} title={title} selected={day}
      maxDate={new Date(max + "T12:00:00")} onSelect={value => {
        setDay(value);
        onSelect(localDateKey(value));
        dialog.current.close();
      }} onClose={() => { setOpen(false); trigger.current.focus(); }} />
  </>;
}
