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
mostrarAvisoPendiente();
