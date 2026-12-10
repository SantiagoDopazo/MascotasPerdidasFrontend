import { createRoot } from "react-dom/client";
import { requerirSesion } from "../shared/ui.js";
import ReportInbox from "../reports/ReportInbox.jsx";
import ZoneCatalog from "../zones/admin.jsx";
import CreateAdministrator from "./CreateAdministrator.jsx";
import "./layout.css";

function AdminHome() {
  return <>
    <h1>Administración</h1>
    <nav aria-label="Secciones de administración" className="admin-sections">
      <a href="administracion.html?vista=reportes">
        <span><strong>Reportes</strong><small>Revisar publicaciones reportadas</small></span>
        <span className="admin-chevron" aria-hidden="true" />
      </a>
      <a href="zonas.html">
        <span><strong>Zonas</strong><small>Países, provincias y divisiones territoriales</small></span>
        <span className="admin-chevron" aria-hidden="true" />
      </a>
      <a href="administracion.html?vista=administradores">
        <span><strong>Administradores</strong><small>Crear cuentas con permisos de administración</small></span>
        <span className="admin-chevron" aria-hidden="true" />
      </a>
    </nav>
  </>;
}

const user = requerirSesion();
if (user) {
  const view = location.pathname.endsWith("/zonas.html") ? "zonas" : new URLSearchParams(location.search).get("vista");
  const sections = new Map([
    ["reportes", ["Reportes", <ReportInbox />]],
    ["zonas", ["Zonas", <ZoneCatalog />]],
    ["administradores", ["Administradores", <CreateAdministrator />]],
  ]);
  let page = <AdminHome />;
  if (user.rol !== "ADMIN") {
    page = <>
      <h1>Acceso restringido</h1>
      <p>Necesitás permisos de administración para entrar.</p>
      <a href="publicaciones.html">Volver a Publicaciones</a>
    </>;
  } else if (sections.has(view)) {
    const [label, content] = sections.get(view);
    page = <>
      <nav aria-label="Ruta de navegación" className="admin-breadcrumb">
        <a href="administracion.html">Administración</a><span aria-hidden="true">/</span><span aria-current="page">{label}</span>
      </nav>
      {content}
    </>;
  }
  createRoot(document.getElementById("admin-app")).render(page);
}

