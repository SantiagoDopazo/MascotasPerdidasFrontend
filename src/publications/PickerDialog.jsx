import { useId } from "react";
import "../../css/date-filter.css";

export default function PickerDialog({ dialog, title, onClose, children }) {
  const titleId = useId();
  return <dialog ref={dialog} className="date-dialog" aria-labelledby={titleId} onClose={onClose}>
    <h2 id={titleId}>{title}</h2>
    {children}
    <button className="btn btn-outline" type="button" onClick={() => dialog.current.close()}>Cancelar</button>
  </dialog>;
}
