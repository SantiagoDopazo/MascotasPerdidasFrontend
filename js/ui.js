// Piezas de interfaz compartidas por todas las páginas:
// navbar según la sesión, tarjetas de publicación, diálogo de confirmación y avisos.
// Requiere que antes se haya cargado api.js.

// Evita que texto escrito por usuarios se interprete como HTML (seguridad)
function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function inicial(usuario) {
  return escapar((usuario.nombreUsuario || usuario.email).charAt(0).toUpperCase());
}

function formatearFecha(iso) {
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

// ---------------------------------------------------------
// Sesión
// ---------------------------------------------------------

// Para páginas que sólo puede ver un usuario logueado.
// Si es visitante, lo manda al login y después lo trae de vuelta.
function requerirSesion() {
  const usuario = usuarioActual();
  if (!usuario) {
    const paginaActual = location.pathname.split("/").pop() + location.search;
    location.replace(`login.html?volver=${encodeURIComponent(paginaActual)}`);
  }
  return usuario;
}

// Navbar: si hay sesión muestra Publicar / perfil / Salir, si no Iniciar sesión / Registrarse
function renderNavbar() {
  const acciones = document.querySelector(".nav-actions[data-sesion]");
  if (!acciones) return;

  const usuario = usuarioActual();
  if (!usuario) {
    acciones.innerHTML = `
      <a href="login.html" class="btn btn-outline">Iniciar sesión</a>
      <a href="registro.html" class="btn">Registrarse</a>
    `;
    return;
  }

  acciones.innerHTML = `
    <a href="publicar.html" class="btn">+ Publicar</a>
    <a href="perfil.html" class="nav-user" title="Mi perfil">
      <span class="avatar avatar-sm">${inicial(usuario)}</span>
      <span class="nav-user-name">${escapar(usuario.nombreUsuario)}</span>
    </a>
    <button type="button" class="btn btn-outline nav-logout">Salir</button>
  `;
  acciones.querySelector(".nav-logout").addEventListener("click", () => {
    cerrarSesion();
    location.href = "index.html";
  });
}

// ---------------------------------------------------------
// Tarjeta de publicación
// ---------------------------------------------------------

// Si el usuario puede editarla (dueño o admin) muestra los botones Editar / Eliminar
function crearTarjeta(pet, usuario = null) {
  const emoji = pet.tipo === "perro" ? "🐶" : "🐱";
  const portada = pet.fotos && pet.fotos.length
    ? `<img src="${escapar(pet.fotos[0])}" alt="Foto de ${escapar(pet.nombre)}">`
    : emoji;
  const cantidadFotos = pet.fotos && pet.fotos.length > 1
    ? `<span class="photo-count">📷 ${pet.fotos.length}</span>`
    : "";

  const acciones = puedeEditar(pet, usuario)
    ? `<div class="pet-actions">
         <a href="publicar.html?id=${encodeURIComponent(pet.id)}" class="btn btn-outline btn-sm">Editar</a>
         <button type="button" class="btn btn-danger-outline btn-sm" data-borrar="${escapar(pet.id)}">Eliminar</button>
       </div>`
    : "";

  return `
    <article class="pet-card">
      <div class="pet-photo">
        ${portada}
        <span class="badge badge-${escapar(pet.estado)}">${escapar(pet.estado)}</span>
        ${cantidadFotos}
      </div>
      <div class="pet-info">
        <h3>${escapar(pet.nombre)}</h3>
        <p class="pet-zona">📍 ${escapar(pet.zona)}</p>
        <p class="pet-desc">${escapar(pet.descripcion)}</p>
        <p class="pet-fecha">${formatearFecha(pet.fecha)}</p>
        ${acciones}
      </div>
    </article>
  `;
}

// Conecta los botones "Eliminar" de las tarjetas dentro de un contenedor.
// alBorrar() se llama después de borrar, para volver a dibujar la lista.
function activarBorrado(contenedor, alBorrar) {
  contenedor.addEventListener("click", async (e) => {
    const boton = e.target.closest("[data-borrar]");
    if (!boton) return;

    const ok = await confirmar({
      titulo: "¿Eliminar publicación?",
      mensaje: "Se va a borrar la publicación con todas sus fotos. Esta acción no se puede deshacer.",
      textoBoton: "Eliminar"
    });
    if (!ok) return;

    boton.disabled = true;
    try {
      await borrarPublicacion(boton.dataset.borrar);
      mostrarAviso("Publicación eliminada.");
      alBorrar();
    } catch (err) {
      boton.disabled = false;
      mostrarAviso(err.message, "error");
    }
  });
}

// ---------------------------------------------------------
// Diálogo de confirmación (reemplaza al confirm() del navegador)
// ---------------------------------------------------------
function confirmar({ titulo, mensaje, textoBoton = "Confirmar" }) {
  return new Promise(resolve => {
    const dialogo = document.createElement("dialog");
    dialogo.className = "dialog";
    dialogo.innerHTML = `
      <h3>${escapar(titulo)}</h3>
      <p>${escapar(mensaje)}</p>
      <div class="dialog-actions">
        <button type="button" class="btn btn-outline" data-respuesta="no">Cancelar</button>
        <button type="button" class="btn btn-danger" data-respuesta="si">${escapar(textoBoton)}</button>
      </div>
    `;
    document.body.appendChild(dialogo);

    let respuesta = false;
    dialogo.addEventListener("click", (e) => {
      const boton = e.target.closest("[data-respuesta]");
      // click en un botón, o en el fondo oscuro (fuera del cuadro) para cancelar
      if (boton || e.target === dialogo) {
        respuesta = boton?.dataset.respuesta === "si";
        dialogo.close();
      }
    });
    dialogo.addEventListener("close", () => {
      dialogo.remove();
      resolve(respuesta);
    });

    dialogo.showModal();
  });
}

// ---------------------------------------------------------
// Aviso flotante ("toast")
// ---------------------------------------------------------
function mostrarAviso(texto, tipo = "ok") {
  const aviso = document.createElement("div");
  aviso.className = `toast toast-${tipo}`;
  aviso.setAttribute("role", "status");
  aviso.textContent = texto;
  document.body.appendChild(aviso);
  setTimeout(() => aviso.classList.add("toast-saliendo"), 2600);
  setTimeout(() => aviso.remove(), 3000);
}

// ---------------------------------------------------------
// Redes sociales del footer
// ---------------------------------------------------------
// Cambiá acá los links cuando tengan las cuentas (con "#" no llevan a ningún lado).
// Para sacar una red, borrá su línea.
const REDES = [
  {
    nombre: "Instagram",
    url: "#",
    icono: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <rect x="3" y="3" width="18" height="18" rx="5"/>
              <circle cx="12" cy="12" r="4"/>
              <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor"/>
            </svg>`
  },
  {
    nombre: "Facebook",
    url: "#",
    icono: `<svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.4H7.6V14h2.8v8h3.1z"/>
            </svg>`
  },
  {
    nombre: "TikTok",
    url: "#",
    icono: `<svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M16.6 3c.4 2.2 1.8 3.6 3.9 3.8v3.1c-1.5 0-2.8-.4-3.9-1.1v6.1c0 3.3-2.5 5.6-5.6 5.6-3.1 0-5.5-2.4-5.5-5.4 0-3.3 2.8-5.8 6.2-5.4v3.2c-1.6-.4-3 .7-3 2.2 0 1.3 1 2.3 2.3 2.3 1.4 0 2.4-1 2.4-2.6V3h3.2z"/>
            </svg>`
  },
  {
    nombre: "WhatsApp",
    url: "#",
    icono: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
              <path d="M3.5 20.5l1.3-4A8.5 8.5 0 1 1 8 19.3l-4.5 1.2z"/>
              <path d="M9.2 8.3c-.3.9 0 2.2 1.1 3.5 1.2 1.4 2.6 2.2 3.6 2.1l.9-1-1.5-1-.8.6c-.7-.3-1.5-1-1.9-1.8l.6-.8-.9-1.6-1.1 0z" fill="currentColor" stroke-width="0.6"/>
            </svg>`
  }
];

function renderRedes() {
  document.querySelectorAll("[data-redes]").forEach(contenedor => {
    contenedor.innerHTML = REDES.map(red => `
      <a href="${escapar(red.url)}" class="social-link" aria-label="${red.nombre}" title="${red.nombre}"
         ${red.url !== "#" ? 'target="_blank" rel="noopener noreferrer"' : ""}>
        ${red.icono}
      </a>
    `).join("");
  });
}

// Para mostrar un aviso en la página siguiente (ej: "Publicación creada" después de redirigir)
function avisarAlCargar(texto, tipo = "ok") {
  sessionStorage.setItem("aviso", JSON.stringify({ texto, tipo }));
}

function mostrarAvisoPendiente() {
  const pendiente = JSON.parse(sessionStorage.getItem("aviso") || "null");
  if (pendiente) {
    sessionStorage.removeItem("aviso");
    mostrarAviso(pendiente.texto, pendiente.tipo);
  }
}

renderNavbar();
renderRedes();
mostrarAvisoPendiente();
