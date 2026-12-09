import { authenticated, usuarioActual } from "../auth/session.js";

const root = "/api/user";
const conversations = root + "/conversations";
export const inboxUrl = conversations;
export const historyUrl = id => conversations + "/" + id + "/messages";
export const contactUrl = id => root + "/publications/" + id + "/messages";
export const threadLink = id => "mensajes.html?id=" + id;

export function readPage(url, page, signal) {
  return authenticated(url + "?page=" + page, { signal }, { 404: "Esta conversación no está disponible." });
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

// El historial devuelve mensajes sin repetir los datos de cabecera de la bandeja.
const contextKey = () => "chat.context." + usuarioActual()?.id;
export function rememberThread(id, title, username) {
  sessionStorage.setItem(contextKey(), JSON.stringify({ id, title, username }));
}
export function threadContext(id) {
  const saved = JSON.parse(sessionStorage.getItem(contextKey()) || "null");
  return String(saved?.id) === id ? saved : null;
}

