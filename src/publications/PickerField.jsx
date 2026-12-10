import { useRef, useState } from "react";
import PickerDialog from "./PickerDialog.jsx";
import "./date-field.css";

export default function PickerField({ id, value, display, title, describedBy, invalid, buttonRef, children }) {
  const dialog = useRef(null);
  const internalRef = useRef(null);
  const trigger = buttonRef ?? internalRef;
  const [open, setOpen] = useState(false);
  return <>
    <button ref={trigger} type="button" id={id} name={id} value={value} className="publication-date"
      aria-invalid={invalid} aria-haspopup="dialog" aria-describedby={describedBy} aria-labelledby={id + "-label " + id + "-value"}
      onClick={() => { setOpen(true); dialog.current.showModal(); }}>
      <span id={id + "-value"}>{display}</span>
    </button>
    <PickerDialog dialog={dialog} title={title} onClose={() => {
      if (!dialog.current.open) {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      {open && children(() => dialog.current.close())}
    </PickerDialog>
  </>;
}
