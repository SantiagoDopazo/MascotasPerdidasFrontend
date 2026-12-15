import { useRef, useState } from "react";
import { publicDetailLink } from "./navigation.js";

function ShareIcon({ children }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}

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
        setManual(false);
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
      <a href={whatsapp.href} target="_blank" rel="noopener noreferrer">
        <ShareIcon>
          <path d="M3 21l1.3-4.5A9.5 9.5 0 1 1 7.5 20Z" />
          <path d="M8 7.5h1.5l1.1 2.7-1.1 1.2a8 8 0 0 0 3.1 3.1l1.2-1.1 2.7 1.1V16c-.5 1.1-1.7 1.5-3.2 1C10 16 8 14 7 10.7c-.5-1.5-.1-2.7 1-3.2Z" strokeWidth="1.4" />
        </ShareIcon>
        Compartir por WhatsApp
      </a>
      <button type="button" onClick={copy}>
        <ShareIcon>
          <rect x="8" y="8" width="13" height="13" rx="2" />
          <path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1" />
        </ShareIcon>
        Copiar enlace
      </button>
      <input ref={input} hidden={!manual} aria-label="Enlace al aviso" value={url} readOnly onFocus={e => e.target.select()} />
      <span role="status">{message}</span>
      <a href={"cartel.html?" + new URLSearchParams({ id: publication.id })}>
        <ShareIcon>
          <path d="M6 8V3h12v5M6 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M17 11h1" />
          <path d="M6 14h12v7H6z" />
        </ShareIcon>
        Crear cartel para imprimir
      </a>
    </div>
  </details>;
}

