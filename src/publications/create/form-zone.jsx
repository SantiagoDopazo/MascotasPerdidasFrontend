import { createRoot } from "react-dom/client";
import { useState } from "react";
import ZonePicker from "../ZonePicker.jsx";

export function mountFormZone(element, initialText) {
  function FormZone() {
    const [id, setId] = useState("");
    return <ZonePicker id="zona" selectedId={id} initialText={initialText} required
      onSelect={value => {
        setId(value);
        document.getElementById("error-zona").textContent = "";
      }} />;
  }
  createRoot(element).render(<FormZone />);
}
