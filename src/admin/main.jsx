import { createRoot } from "react-dom/client";
import { requerirSesion } from "../shared/ui.js";
import ReportInbox from "../reports/ReportInbox.jsx";
import ZoneCatalog from "../zones/admin.jsx";
import CreateAdministrator from "./CreateAdministrator.jsx";
import "./layout.css";

const sections = [
  { id: "reportes", label: "Reportes", description: "Revisar publicaciones reportadas", Page: ReportInbox },
  { id: "zonas", label: "Zonas", description: "Países, provincias y divisiones territoriales", href: "zonas.html", Page: ZoneCatalog },
  { id: "administradores", label: "Administradores", description: "Crear cuentas con permisos de administración", Page: CreateAdministrator },
];

function AdminHome() {
  return <>
    <h1>Administración</h1>
    <nav aria-label="Secciones de administración" className="admin-sections">
      {sections.map(({ id, href, label, description }) => <a key={id} href={href ?? `administracion.html?vista=${id}`}>
        <span><strong>{label}</strong><small>{description}</small></span>
        <span className="admin-chevron" aria-hidden="true" />
      </a>)}
    </nav>
  </>;
}

const user = requerirSesion();
if (user) {
  const view = location.pathname.endsWith("/zonas.html") ? "zonas" : new URLSearchParams(location.search).get("vista");
  const section = sections.find(item => item.id === view);
  let page = <AdminHome />;
  if (user.rol !== "ADMIN") {
    page = <>
      <h1>Acceso restringido</h1>
      <p>Necesitás permisos de administración para entrar.</p>
      <a href="publicaciones.html">Volver a Publicaciones</a>
    </>;
  } else if (section) {
    const { label, Page } = section;
    page = <>
      <nav aria-label="Ruta de navegación" className="admin-breadcrumb">
        <a href="administracion.html">Administración</a><span aria-hidden="true">/</span><span aria-current="page">{label}</span>
      </nav>
      <Page />
    </>;
  }
  createRoot(document.getElementById("admin-app")).render(page);
}

