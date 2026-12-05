// Página "Mi perfil": ver/editar nombre de usuario, mis publicaciones, cerrar sesión y borrar cuenta.

let usuario = requerirSesion();

const formPerfil = document.getElementById("form-perfil");
const inputNombre = document.getElementById("nombreUsuario");
const btnGuardar = document.getElementById("btn-guardar");
const gridMias = document.getElementById("mis-publicaciones");

const NOMBRE_REGEX = /^[a-zA-Z0-9_.]{3,30}$/;

// ---------------------------------------------------------
// Datos del usuario
// ---------------------------------------------------------
function mostrarUsuario() {
  document.getElementById("perfil-avatar").innerHTML = inicial(usuario);
  document.getElementById("perfil-nombre").textContent = usuario.nombreUsuario;
  document.getElementById("perfil-email").textContent = usuario.email;
  document.getElementById("perfil-rol").textContent = usuario.rol;
  inputNombre.value = usuario.nombreUsuario;
  formPerfil.email.value = usuario.email;
  btnGuardar.disabled = true;
}

function validarNombre(nombre) {
  if (!nombre) return "Ingresá un nombre de usuario.";
  if (!NOMBRE_REGEX.test(nombre)) {
    return "Entre 3 y 30 caracteres: letras, números, punto o guion bajo.";
  }
  return "";
}

// El botón "Guardar" sólo se habilita si hay cambios
inputNombre.addEventListener("input", () => {
  btnGuardar.disabled = inputNombre.value.trim() === usuario.nombreUsuario;
  mostrarError("nombreUsuario", "");
});

formPerfil.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nombre = inputNombre.value.trim();
  const error = validarNombre(nombre);
  mostrarError("nombreUsuario", error);
  if (error) return;

  btnGuardar.disabled = true;
  btnGuardar.textContent = "Guardando...";
  try {
    usuario = await actualizarNombreUsuario(nombre);
    mostrarUsuario();
    renderNavbar(); // el navbar muestra el nombre nuevo
    mostrarAviso("Datos actualizados.");
  } catch (err) {
    mostrarError("nombreUsuario", err.message);
    btnGuardar.disabled = false;
  } finally {
    btnGuardar.textContent = "Guardar cambios";
  }
});

function mostrarError(campo, mensaje) {
  document.getElementById(`error-${campo}`).textContent = mensaje;
  document.getElementById(campo).classList.toggle("input-error", Boolean(mensaje));
}

// ---------------------------------------------------------
// Mis publicaciones
// ---------------------------------------------------------
async function mostrarMisPublicaciones() {
  const mias = await obtenerMisPublicaciones();
  document.getElementById("mis-count").textContent = mias.length ? `${mias.length}` : "";

  if (mias.length === 0) {
    gridMias.innerHTML = `
      <div class="empty-message">
        <p>Todavía no publicaste ninguna mascota.</p>
        <a href="publicar.html" class="btn btn-sm">Crear mi primera publicación</a>
      </div>`;
    return;
  }
  gridMias.innerHTML = mias.map(p => crearTarjeta(p, usuario)).join("");
}

activarBorrado(gridMias, mostrarMisPublicaciones);

// ---------------------------------------------------------
// Cerrar sesión y borrar cuenta
// ---------------------------------------------------------
document.getElementById("btn-logout").addEventListener("click", () => {
  cerrarSesion();
  location.href = "index.html";
});

document.getElementById("btn-borrar-cuenta").addEventListener("click", async (e) => {
  const boton = e.currentTarget; // se guarda antes del await (después currentTarget es null)
  const ok = await confirmar({
    titulo: "¿Borrar tu cuenta?",
    mensaje: "Se van a borrar tu cuenta y todas tus publicaciones. Esta acción no se puede deshacer.",
    textoBoton: "Sí, borrar mi cuenta"
  });
  if (!ok) return;

  boton.disabled = true;
  try {
    await borrarCuenta();
    location.href = "index.html";
  } catch (err) {
    boton.disabled = false;
    mostrarAviso(err.message, "error");
  }
});

// ---------------------------------------------------------
if (usuario) {
  mostrarUsuario();
  mostrarMisPublicaciones();
}
