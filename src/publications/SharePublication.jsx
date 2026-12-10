import { useRef, useState } from "react";
import { publicDetailLink } from "./navigation.js";

export default function SharePublication({ publication }) {
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState(false);
  const input = useRef(null);
  const url = publicDetailLink(publication.id);
  const whatsapp = new URL("https://wa.me/");
  whatsapp.searchParams.set("text", [publication.title, publication.zone, url].join(" · "));

  async function copy() {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setMessage("Enlace copiado.");
        return;
      } catch { /* En HTTP local o sin permiso, el navegador puede usar la selección. */ }
    }
    const field = input.current;
    field.hidden = false;
    field.focus();
    field.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch { /* Mantener el enlace seleccionado. */ }
    field.hidden = copied;
    setManual(!copied);
    setMessage(copied ? "Enlace copiado." : "Seleccioná y copiá el enlace.");
  }

  return <details className="detail-share">
    <summary>Compartir aviso</summary>
    <div className="share-actions">
    <a href={whatsapp.href} target="_blank" rel="noopener noreferrer">Compartir por WhatsApp</a>
    <button type="button" onClick={copy}>Copiar enlace</button>
    <a href={"cartel.html?" + new URLSearchParams({ id: publication.id })}>Preparar cartel para imprimir</a>
    <input ref={input} hidden={!manual} aria-label="Enlace al aviso" value={url} readOnly onFocus={e => e.target.select()} />
    <span role="status">{message}</span>
  </div>
  </details>;
}

