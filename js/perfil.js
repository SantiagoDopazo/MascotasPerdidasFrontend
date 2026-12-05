import { createElement } from "react";
import { createRoot } from "react-dom/client";
import MyPublications from "../src/publications/MyPublications.jsx";
import { cerrarSesion } from "./api.js";
import { borradoresDe } from "./borradores.js";
import { requerirSesion } from "./ui.js";

const user = requerirSesion();
const publicationsPanel = document.getElementById("mis-publicaciones");

function link(label, href) {
  const anchor = document.createElement("a");
  anchor.textContent = label;
  anchor.href = href;
  return anchor;
}

if (user) {
  document.getElementById("perfil-avatar").textContent = user.nombreUsuario.charAt(0).toUpperCase();
  document.getElementById("perfil-nombre").textContent = user.nombreUsuario;
  document.getElementById("perfil-email").textContent = user.email;
  document.getElementById("perfil-rol").textContent = user.rol;
  document.getElementById("btn-logout").onclick = () => { cerrarSesion(); location.href = "index.html"; };
  const section = document.getElementById("borradores");
  for (const draft of borradoresDe(user.email)) {
    const item = document.createElement("li");
    item.append(link("Completar y publicar · " + draft.nombre, "publicar.html?borrador=" + encodeURIComponent(draft.id)));
    section.querySelector("ul").append(item);
    section.hidden = false;
  }
  createRoot(publicationsPanel).render(createElement(MyPublications));
}

