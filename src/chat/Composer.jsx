import { useState } from "react";
import { sendMessage } from "./api.js";
import { requerirSesion } from "../shared/ui.js";
import "../../css/chat.css";

export default function Composer({ url, label, onSent, autoFocus = false }) {
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const length = Array.from(body).length;
  async function submit(event) {
    event.preventDefault();
    if (pending || !body.trim() || length > 2000) return;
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
  return <form className="chat-compose" onSubmit={submit}>
    <label htmlFor="chat-body">{label}</label>
    <textarea id="chat-body" rows="3" value={body} autoFocus={autoFocus}
      aria-describedby="chat-length" aria-invalid={length > 2000}
      readOnly={pending} onChange={event => setBody(event.target.value)} />
    <div className="chat-send"><small id="chat-length">{length} / 2000</small>
      <button className="btn" disabled={pending || !body.trim() || length > 2000}>
        {pending ? "Enviando…" : "Enviar mensaje"}
      </button></div>
    {error && <p role="alert">{error}</p>}
  </form>;
}

