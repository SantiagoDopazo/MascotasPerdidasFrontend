export function renderSessionNavbar(usuario) {
  const acciones = document.querySelector(".nav-actions[data-sesion]");
  if (!acciones) return;

  if (!usuario) {
    acciones.innerHTML = `
      <a href="login.html" class="btn btn-outline">Iniciar sesión</a>
      <a href="registro.html" class="btn">Registrarse</a>
    `;
    return;
  }

  const messagesLink = document.createElement("a");
  messagesLink.href = "mensajes.html";
  messagesLink.textContent = "Mensajes";
  if (location.pathname.endsWith("/mensajes.html")) messagesLink.setAttribute("aria-current", "page");
  document.querySelector(".nav-menu")?.append(messagesLink);

  if (usuario.role === "ADMIN") {
    const link = document.createElement("a");
    link.href = "administracion.html";
    link.textContent = "Administración";
    if (location.pathname.endsWith("/administracion.html")) link.setAttribute("aria-current", "page");
    if (location.pathname.endsWith("/zonas.html")) link.setAttribute("aria-current", "location");
    document.querySelector(".nav-menu")?.append(link);
  }

  acciones.innerHTML = `
    <a href="publicar.html" class="btn">+ Publicar</a>
    <a href="notificaciones.html" class="nav-bell" aria-label="Notificaciones" title="Notificaciones">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9ZM10 20a2.2 2.2 0 0 0 4 0"/>
      </svg><span hidden></span>
    </a>
    <a href="perfil.html" class="nav-user" title="Mi perfil">
      <span class="avatar avatar-sm"></span>
      <span class="nav-user-name"></span>
    </a>
    <button type="button" class="btn btn-outline nav-logout">Salir</button>
  `;
  acciones.querySelector(".avatar").textContent = (usuario.username || usuario.email).charAt(0).toUpperCase();
  acciones.querySelector(".nav-user-name").textContent = usuario.username;
  const bell = acciones.querySelector(".nav-bell");
  if (location.pathname.endsWith("/notificaciones.html")) bell.setAttribute("aria-current", "page");
}

