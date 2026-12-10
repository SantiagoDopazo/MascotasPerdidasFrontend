import { createRoot } from "react-dom/client";
import { requerirSesion } from "../shared/ui.js";
import ReportInbox from "../reports/ReportInbox.jsx";
import ZoneCatalog from "../zones/admin.jsx";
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
    </nav>
  </>;
}

const user = requerirSesion();
if (user) {
  const zonesPage = location.pathname.endsWith("/zonas.html");
  const reportsPage = new URLSearchParams(location.search).get("vista") === "reportes";
  let page = <AdminHome />;
  if (user.rol !== "ADMIN") {
    page = <>
      <h1>Acceso restringido</h1>
      <p>Necesitás permisos de administración para entrar.</p>
      <a href="publicaciones.html">Volver a Publicaciones</a>
    </>;
  } else if (zonesPage || reportsPage) {
    page = <>
      <nav aria-label="Ruta de navegación" className="admin-breadcrumb">
        <a href="administracion.html">Administración</a><span aria-hidden="true">/</span><span aria-current="page">{zonesPage ? "Zonas" : "Reportes"}</span>
      </nav>
      {zonesPage ? <ZoneCatalog /> : <ReportInbox />}
    </>;
  }
  createRoot(document.getElementById("admin-app")).render(page);
}

