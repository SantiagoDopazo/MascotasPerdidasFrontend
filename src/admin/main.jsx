import { createRoot } from "react-dom/client";
import { requerirSesion } from "../shared/ui.js";
import ZoneCatalog from "../zones/admin.jsx";
import "./layout.css";

function AdminHome() {
  return <>
    <h1>Administración</h1>
    <nav aria-label="Secciones de administración" className="admin-sections">
      <a href="zonas.html">
        <span><strong>Zonas</strong><small>Países, provincias y divisiones territoriales</small></span>
        <span className="admin-chevron" aria-hidden="true" />
      </a>
    </nav>
  </>;
}

const user = requerirSesion();
if (user) {
  const zonesPage = location.pathname.endsWith("/zonas.html");
  let page = <AdminHome />;
  if (user.rol !== "ADMIN") {
    page = <>
      <h1>Acceso restringido</h1>
      <p>Necesitás permisos de administración para entrar.</p>
      <a href="publicaciones.html">Volver a Publicaciones</a>
    </>;
  } else if (zonesPage) {
    page = <>
      <nav aria-label="Ruta de navegación" className="admin-breadcrumb">
        <a href="administracion.html">Administración</a><span aria-hidden="true">/</span><span aria-current="page">Zonas</span>
      </nav>
      <ZoneCatalog />
    </>;
  }
  createRoot(document.getElementById("admin-app")).render(page);
}

