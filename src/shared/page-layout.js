import { readFileSync } from "node:fs";

const paw = readFileSync(new URL("../../public/paw.svg", import.meta.url), "utf8");
const footerPaw = '<svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><use href="#paw"></use></svg>';

function brand(icon) {
  return `<a href="index.html" class="logo">${icon} Mascotas Perdidas</a>`;
}

const guestActions = `<div class="nav-actions" data-sesion>
  <a href="login.html" class="btn btn-outline">Iniciar sesión</a>
  <a href="registro.html" class="btn">Registrarse</a>
</div>`;

const serviceStatus = `<section id="service-status" role="main" aria-labelledby="service-title">
  <div class="container">
    <div aria-live="polite">
      <h1 id="service-title">Conectando con Mascotas Perdidas…</h1>
      <p id="service-message"></p>
    </div>
    <button id="service-retry" type="button" class="btn" hidden>Reintentar</button>
  </div>
</section>`;

function header(page) {
  function navLink(href, label) {
    let current = "";
    if (page === href) current = ' aria-current="page"';
    if (["detalle.html", "similares.html"].includes(page) && href === "publicaciones.html") current = ' aria-current="location"';
    return `<a href="${href}"${current}>${label}</a>`;
  }

  const isAuthForm = ["login.html", "registro.html", "confirmar.html"].includes(page);
  return `<header class="navbar">
    <div class="container">
      ${brand(paw)}
      <nav class="nav-menu" aria-label="Navegación principal">
        ${navLink("index.html", "Inicio")}
        ${navLink("publicaciones.html", "Publicaciones")}
      </nav>
      ${isAuthForm ? "" : guestActions}
    </div>
  </header><template id="site-header-ready"></template>`;
}

const tagline = "Ayudamos a las mascotas a volver a casa";
const socialLinks = '<div class="social-links" data-redes hidden></div>';
const compactFooter = `<div class="footer-compact">
  <span>Mascotas Perdidas · ${tagline}</span>
  ${socialLinks}
</div>`;
const fullFooter = `<div class="footer-top">
  <div>${brand(footerPaw)}<p class="footer-text">${tagline}.</p></div>
  <div class="footer-social" hidden><span class="footer-social-title">Seguinos</span>${socialLinks}</div>
</div>
<div class="footer-bottom">© 2026 Mascotas Perdidas · Hecho con 🐾 para que vuelvan a casa</div>`;

export function renderPageLayout(html, page) {
  return html.replace("<!-- site-header -->", () => serviceStatus + header(page))
    .replace(/<!-- site-footer(-compact)? -->/, (_, compact) =>
      `<footer class="footer"><div class="container">${compact ? compactFooter : fullFooter}</div></footer>`);
}

