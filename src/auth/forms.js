import { iniciarSesion, reenviarConfirmacion, registrarUsuario, usuarioActual } from "./session.js";

const form = document.querySelector(".auth-form");
const campos = form.elements;
const esRegistro = Boolean(campos.username);
const botonEnviar = form.querySelector('[type="submit"]');
const mensaje = document.getElementById("form-message");
const estado = document.getElementById("auth-status");
const reenviar = document.getElementById("resend-confirmation");
const enlaceAlternativo = document.querySelector(".auth-switch a");
enlaceAlternativo.search = location.search;

function paginaDeVuelta() {
  const volver = new URLSearchParams(location.search).get("volver") || "";
  return /^[\w-]+\.html(\?[\w=&%.+*-]*)?$/.test(volver) ? volver : "index.html";
}

if (usuarioActual()) location.replace(paginaDeVuelta());

function errorDeCampo(input) {
  const valor = input.value;
  switch (input.name) {
    case "username":
      return valor.trim().length < input.minLength ? `Ingresá un nombre de al menos ${input.minLength} caracteres.` : "";
    case "email":
      if (!valor.trim()) return "Ingresá tu email.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim()) ? "" : "Ingresá un email válido.";
    case "password":
      if (!valor) return "Ingresá tu contraseña.";
      return valor.length < input.minLength ? `Usá al menos ${input.minLength} caracteres.` : "";
    case "password2":
      if (!valor) return "Repetí tu contraseña.";
      return valor !== campos.password.value ? "Las contraseñas no coinciden." : "";
  }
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
  if (!esReenvio) botonEnviar.textContent = esRegistro ? "Creando cuenta…" : "Ingresando…";
  const email = campos.email.value.trim().toLowerCase();
  const password = campos.password.value;
  try {
    if (esRegistro) {
      await registrarUsuario(campos.username.value.trim(), email, password);
      form.reset();
      form.hidden = true;
      estado.textContent = `Te enviamos un enlace a ${email}. Abrilo para confirmar tu cuenta. Si no lo encontrás, revisá la carpeta de spam.`;
      estado.focus();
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

