import { iniciarSesion, reenviarConfirmacion, registrarUsuario, usuarioActual } from "./session.js";
import { errorDeAlta } from "./field-error.js";

const form = document.querySelector(".auth-form");
const campos = form.elements;
const esRegistro = Boolean(campos.username);
const botonEnviar = form.querySelector('[type="submit"]');
const mensaje = document.getElementById("form-message");
const estado = document.getElementById("auth-status");
const reenviar = document.getElementById("resend-confirmation");
const enlaceAlternativo = document.querySelector(".auth-switch a");
enlaceAlternativo.search = location.search;

function mostrarRegistroPendiente(email, password) {
  form.reset();
  form.hidden = true;
  document.querySelector(".auth-card h1").textContent = "Revisá tu correo";
  document.getElementById("registration-pending").hidden = false;
  document.getElementById("change-registration").search = location.search;
  const boton = document.getElementById("resend-registration");
  estado.textContent = `Te enviamos un enlace a ${email}. Tu cuenta se creará cuando confirmes el correo.`;
  estado.focus();

  function esperarReenvio() {
    const disponible = Date.now() + 60000;
    boton.disabled = true;
    function actualizar() {
      const segundos = Math.ceil((disponible - Date.now()) / 1000);
      if (segundos > 0) {
        boton.textContent = `Reenviar en ${segundos} s`;
        setTimeout(actualizar, 1000);
      } else {
        boton.textContent = "Reenviar correo";
        boton.disabled = false;
      }
    }
    actualizar();
  }

  esperarReenvio();
  boton.onclick = async () => {
    boton.disabled = true;
    estado.textContent = "Enviando…";
    try {
      await reenviarConfirmacion(email, password);
      estado.textContent = `Reenviamos el correo a ${email}. Usá el último enlace para crear tu cuenta.`;
      esperarReenvio();
    } catch (error) {
      estado.textContent = error.message;
      boton.disabled = false;
    }
  };
}

function paginaDeVuelta() {
  const volver = new URLSearchParams(location.search).get("volver") || "";
  return /^[\w-]+\.html(\?[\w=&%.+*-]*)?$/.test(volver) ? volver : "index.html";
}

if (usuarioActual()) location.replace(paginaDeVuelta());

function errorDeCampo(input) {
  if (input === campos.password2) {
    if (!input.value) return "Repetí tu contraseña.";
    return input.value !== campos.password.value ? "Las contraseñas no coinciden." : "";
  }
  if (esRegistro) return errorDeAlta(input);
  if (input === campos.password) return input.value ? "" : "Ingresá tu contraseña.";
  if (!input.value.trim()) return "Ingresá tu email.";
  // Admitir también direcciones aceptadas por el registro anterior.
  const formatoAnterior = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return input.validity.typeMismatch && !formatoAnterior.test(input.value.trim()) ? "Ingresá un email válido." : "";
}

const inputs = [...form.querySelectorAll("input")];
function validar(input) {
  const error = document.getElementById(`error-${input.id}`);
  const texto = errorDeCampo(input);
  error.textContent = texto;
  input.setAttribute("aria-invalid", String(Boolean(texto)));
}

// Mientras se corrige, actualizar solo los errores que ya se mostraron.
form.addEventListener("input", () => {
  if (reenviar) reenviar.hidden = true;
  estado.textContent = "";
  for (const input of inputs) {
    if (input.getAttribute("aria-invalid") === "true") validar(input);
  }
});

form.querySelectorAll(".toggle-password").forEach(boton => {
  const input = document.getElementById(boton.getAttribute("aria-controls"));
  boton.addEventListener("click", () => {
    const mostrar = input.type === "password";
    input.type = mostrar ? "text" : "password";
    const accion = mostrar ? "Ocultar" : "Mostrar";
    boton.textContent = accion;
    boton.setAttribute("aria-label", accion + (input === campos.password2 ? " contraseña repetida" : " contraseña"));
  });
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (botonEnviar.disabled) return;
  mensaje.textContent = "";
  estado.textContent = "";
  inputs.forEach(validar);
  const invalido = form.querySelector('[aria-invalid="true"]');
  if (invalido) {
    invalido.focus();
    return;
  }

  const etiqueta = botonEnviar.textContent;
  botonEnviar.disabled = true;
  const esReenvio = reenviar && event.submitter === reenviar;
  if (reenviar) reenviar.disabled = true;
  if (!esReenvio) botonEnviar.textContent = esRegistro ? "Enviando…" : "Ingresando…";
  const email = campos.email.value.trim().toLowerCase();
  const password = campos.password.value;
  try {
    if (esRegistro) {
      await registrarUsuario(campos.username.value.trim(), email, password);
      mostrarRegistroPendiente(email, password);
    } else if (esReenvio) {
      await reenviarConfirmacion(email, password);
      estado.textContent = "Revisá tu correo y usá el último enlace que recibiste.";
    } else {
      await iniciarSesion(email, password);
      location.replace(paginaDeVuelta());
    }
  } catch (error) {
    mensaje.textContent = error.message;
    if (reenviar && error.status === 403) reenviar.hidden = false;
  } finally {
    if (reenviar) reenviar.disabled = false;
    botonEnviar.textContent = etiqueta;
    botonEnviar.disabled = false;
  }
});

