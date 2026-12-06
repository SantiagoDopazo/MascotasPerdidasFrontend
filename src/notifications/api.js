import { authenticated } from "../auth/session.js";

const endpoint = "/api/user/notifications";

export function listNotifications(page) {
  return authenticated(endpoint + "?page=" + page);
}

export function unreadCount() {
  return authenticated(endpoint + "/unread-count");
}

export function setReadStatus(id, readStatus) {
  return authenticated(endpoint + "/" + encodeURIComponent(id) + "/read-status", {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ readStatus })
  }, { 404: "Esta notificación ya no está disponible." });
}

