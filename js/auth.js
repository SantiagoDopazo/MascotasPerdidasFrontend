// Lógica de las páginas de inicio de sesión y registro (email + contraseña).
//
// Por ahora no hay backend: los usuarios se guardan en localStorage del navegador
// para poder probar el flujo. Cuando exista la API, sólo hay que reemplazar
// las funciones loginUsuario() y registrarUsuario() por llamadas fetch().

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

// ---------------------------------------------------------
// "API" simulada (reemplazar por fetch al backend)
// ---------------------------------------------------------
function obtenerUsuarios() {
  return JSON.parse(localStorage.getItem("usuarios") || "[]");
}

async function registrarUsuario(email, password) {
  // Ejemplo con backend:
  // const res = await fetch("/api/auth/registro", {
  //   method: "POST",
  //   headers: { "Content-Type": "application/json" },
  //   body: JSON.stringify({ email, password })
  // });
  const usuarios = obtenerUsuarios();
  if (usuarios.some(u => u.email === email)) {
    throw new Error("Ya existe una cuenta con ese email.");
  }
  // OJO: guardar la contraseña así es sólo para la simulación.
  // En el backend real se guarda hasheada.
  usuarios.push({ email, password });
  localStorage.setItem("usuarios", JSON.stringify(usuarios));
  return { email };
}

async function loginUsuario(email, password) {
  // Ejemplo con backend:
  // const res = await fetch("/api/auth/login", { method: "POST", ... });
  const usuario = obtenerUsuarios().find(u => u.email === email && u.password === password);
  if (!usuario) {
    throw new Error("Email o contraseña incorrectos.");
  }
  localStorage.setItem("sesion", JSON.stringify({ email: usuario.email }));
  return { email: usuario.email };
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
      await loginUsuario(email, password);
      mostrarMensaje("¡Bienvenido! Redirigiendo...", "ok");
      setTimeout(() => (window.location.href = "index.html"), 800);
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

    const errores = {
      email: validarEmail(email),
      password: password.length < MIN_PASSWORD
        ? `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`
        : "",
      password2: password2 !== password ? "Las contraseñas no coinciden." : ""
    };
    Object.entries(errores).forEach(([campo, msg]) => mostrarError(campo, msg));
    if (Object.values(errores).some(Boolean)) return;

    try {
      await registrarUsuario(email, password);
      mostrarMensaje("¡Cuenta creada! Ya podés iniciar sesión.", "ok");
      setTimeout(() => (window.location.href = "login.html"), 1200);
    } catch (err) {
      mostrarMensaje(err.message, "error");
    }
  });
}
