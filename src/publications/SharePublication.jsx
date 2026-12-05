import { useRef, useState } from "react";

export default function SharePublication({ publication }) {
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState(false);
  const input = useRef(null);
  const url = new URL("/detalle.html", window.location.origin);
  url.searchParams.set("id", publication.id);
  const whatsapp = new URL("https://wa.me/");
  whatsapp.searchParams.set("text", [publication.title, publication.zone, url.href].join(" · "));

  async function copy() {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url.href);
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

  return <div className="share-actions">
    <a className="btn" href={whatsapp.href} target="_blank" rel="noopener noreferrer">Compartir por WhatsApp</a>
    <button type="button" className="btn btn-outline" onClick={copy}>Copiar enlace</button>
    <input ref={input} hidden={!manual} aria-label="Enlace al aviso" value={url.href} readOnly onFocus={e => e.target.select()} />
    <span role="status">{message}</span>
  </div>;
}

