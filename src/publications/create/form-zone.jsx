import { createRoot } from "react-dom/client";
import LocationField from "../LocationField.jsx";

export function mountFormZone(element, searchOutlet, initialText, onChange) {
  createRoot(element).render(<LocationField searchOutlet={searchOutlet} initialText={initialText} onChange={onChange} />);
}
