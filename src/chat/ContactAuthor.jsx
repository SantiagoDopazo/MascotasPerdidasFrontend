import { useState } from "react";
import { usuarioActual } from "../auth/session.js";
import Composer from "./Composer.jsx";
import { contactUrl, rememberThread, threadLink } from "./api.js";

export default function ContactAuthor({ publication }) {
  const [open, setOpen] = useState(false);
  const user = usuarioActual();
  if (user?.id === publication.author.id) return null;
  if (!user) return <a title="Iniciar sesión para enviar un mensaje" className="btn" href={"login.html?volver=" + encodeURIComponent("detalle.html?id=" + publication.id)}>
    Contactar al autor</a>;
  return <div className="chat-contact">
    <button type="button" className="btn" aria-expanded={open}
      onClick={() => setOpen(!open)}>Contactar al autor</button>
    {open && <Composer url={contactUrl(publication.id)} label={"Mensaje privado para " + publication.author.username}
      autoFocus onSent={message => {
        rememberThread(message.conversationId, publication.title, publication.author.username);
        location.assign(threadLink(message.conversationId));
      }} />}
  </div>;
}

