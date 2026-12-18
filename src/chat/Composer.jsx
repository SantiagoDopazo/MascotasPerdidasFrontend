import { useId, useState } from "react";
import { sendMessage } from "./api.js";
import { requerirSesion } from "../shared/ui.js";
import "../../css/chat.css";

const MAX_LENGTH = 2000;

export default function Composer({ url, label, onSent, autoFocus = false }) {
  const fieldId = useId();
  const lengthId = useId();
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const length = Array.from(body).length;
  const excess = Math.max(0, length - MAX_LENGTH);
  const canSend = !pending && excess === 0 && Boolean(body.trim());
  async function submit(event) {
    event.preventDefault();
    if (!canSend) return;
    setPending(true);
    setError("");
    try {
      const message = await sendMessage(url, body.trim());
      setBody("");
      onSent(message);
    } catch (failure) {
      if (requerirSesion()) setError(failure.message);
    } finally {
      setPending(false);
    }
  }
  return <form className="chat-compose form-group" onSubmit={submit}>
    <label htmlFor={fieldId}>{label}</label>
    <textarea id={fieldId} rows="3" value={body} autoFocus={autoFocus}
      aria-describedby={lengthId} aria-invalid={excess > 0}
      readOnly={pending} onChange={event => setBody(event.target.value)} />
    <div className="chat-send"><small id={lengthId}>
      {excess ? `Acortá el mensaje en ${excess} ${excess === 1 ? "carácter" : "caracteres"}.` : `${length} / ${MAX_LENGTH}`}
    </small>
      <button className="btn" disabled={!canSend}>
        {pending ? "Enviando…" : "Enviar mensaje"}
      </button></div>
    {error && <p role="alert">{error}</p>}
  </form>;
}

