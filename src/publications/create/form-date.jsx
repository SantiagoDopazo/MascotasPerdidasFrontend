import { createRoot } from "react-dom/client";
import DateField from "../DateField.jsx";

export function mountPublicationDate(element, max, onSelect) {
  createRoot(element).render(<DateField id="fecha" max={max} onSelect={onSelect}
    describedBy="error-fecha" title="Elegí la fecha del hecho" />);
}
