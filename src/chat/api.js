import { authenticated } from "../auth/session.js";

const root = "/api/user";
const conversations = root + "/conversations";
export const inboxUrl = conversations;
export const historyUrl = id => conversations + "/" + id + "/messages";
export const contactUrl = id => root + "/publications/" + id + "/messages";
export const threadLink = id => "mensajes.html?id=" + id;

export function readPage(url, page, signal) {
  return authenticated(url + "?page=" + page, { signal }, {
    404: url === inboxUrl ? "No pudimos cargar tus mensajes." : "Esta conversación no está disponible."
  });
}

export function sendMessage(url, body) {
  return authenticated(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body })
  }, {
    400: "Escribí un mensaje de hasta 2000 caracteres.",
    404: "El aviso o la conversación ya no está disponible.",
    409: "Ya no podés iniciar una conversación en este aviso."
  });
}

