import { iniciarSesion, registrarUsuario, usuarioActual } from "./session.js";

// Lógica de las páginas de inicio de sesión y registro (email + contraseña).
//
// Las llamadas al backend (registrarUsuario, iniciarSesion) están en session.js.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

// Página a la que volver después del login (ej: login.html?volver=publicar.html).
// Sólo se aceptan páginas propias, para que nadie arme un link que redirija a otro sitio.
function paginaDeVuelta() {
  const volver = new URLSearchParams(location.search).get("volver") || "";
  return /^[\w-]+\.html(\?[\w=&%.-]*)?$/.test(volver) ? volver : "index.html";
}

// Si ya hay sesión, no tiene sentido mostrar login / registro
if (usuarioActual()) {
  location.replace(paginaDeVuelta());
}

// ---------------------------------------------------------
// Helpers de formulario
// ---------------------------------------------------------
function mostrarError(campo, mensaje) {
  const input = document.getElementById(campo);
  const error = document.getElementById(`error-${campo}`);
  error.textContent = mensaje;
  input.classList.toggle("input-error", Boolean(mensaje));
}

function mostrarMensaje(texto, tipo) {
  const msg = document.getElementById("form-message");
  msg.textContent = texto;
  msg.className = `form-message ${tipo ? "form-message-" + tipo : ""}`;
}

function validarEmail(email) {
  if (!email) return "Ingresá tu email.";
  if (!EMAIL_REGEX.test(email)) return "Ingresá un email válido.";
  return "";
}

// Botón 👁 para mostrar / ocultar la contraseña
document.querySelectorAll(".toggle-password").forEach(boton => {
  boton.addEventListener("click", () => {
    const input = document.getElementById(boton.dataset.target);
    const oculto = input.type === "password";
    input.type = oculto ? "text" : "password";
    boton.setAttribute("aria-label", oculto ? "Ocultar contraseña" : "Mostrar contraseña");
  });
});

// ---------------------------------------------------------
// Iniciar sesión
// ---------------------------------------------------------
const formLogin = document.getElementById("form-login");

if (formLogin) {
  document.querySelector('a[href="registro.html"]').search = location.search;
  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarMensaje("");

    const email = formLogin.email.value.trim().toLowerCase();
    const password = formLogin.password.value;

    const errorEmail = validarEmail(email);
    const errorPassword = password ? "" : "Ingresá tu contraseña.";
    mostrarError("email", errorEmail);
    mostrarError("password", errorPassword);
    if (errorEmail || errorPassword) return;

    try {
      await iniciarSesion(email, password);
      mostrarMensaje("¡Bienvenido! Redirigiendo...", "ok");
      location.replace(paginaDeVuelta());
    } catch (err) {
      mostrarMensaje(err.message, "error");
    }
  });
}

// ---------------------------------------------------------
// Registro
// ---------------------------------------------------------
const formRegistro = document.getElementById("form-registro");

if (formRegistro) {
  formRegistro.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarMensaje("");

    const email = formRegistro.email.value.trim().toLowerCase();
    const password = formRegistro.password.value;
    const password2 = formRegistro.password2.value;

    const username = formRegistro.username.value.trim();
    const errores = {
      username: username.length < 3 ? "Ingresá un nombre de al menos 3 caracteres." : "",
      email: validarEmail(email),
      password: password.length < MIN_PASSWORD
        ? `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`
        : "",
      password2: password2 !== password ? "Las contraseñas no coinciden." : ""
    };
    Object.entries(errores).forEach(([campo, msg]) => mostrarError(campo, msg));
    if (Object.values(errores).some(Boolean)) return;

    try {
      await registrarUsuario(username, email, password);
      mostrarMensaje("¡Cuenta creada! Ya podés iniciar sesión.", "ok");
      location.replace("login.html" + location.search);
    } catch (err) {
      mostrarMensaje(err.message, "error");
    }
  });
}

