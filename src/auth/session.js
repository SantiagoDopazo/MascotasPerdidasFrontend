import { readSession, SESSION, storeSession } from "./session-storage.js";

function session() {
  return readSession(SESSION);
}

// Otra pestaña puede iniciar o cerrar sesión mientras esta vista sigue abierta.
const initialSession = session()?.refreshToken;
function syncSession() {
  if (session()?.refreshToken !== initialSession) location.reload();
}
window.addEventListener("storage", event => {
  if (event.key === SESSION || event.key === null) syncSession();
});
window.addEventListener("pageshow", event => { if (event.persisted) syncSession(); });

export function usuarioActual() {
  const user = session()?.user;
  return user && { id: user.id, email: user.email, nombreUsuario: user.username, rol: user.role };
}

let goingToLogin = false;
export function irAlLogin() {
  if (goingToLogin) return;
  goingToLogin = true;
  const volver = location.pathname.split("/").pop() + location.search;
  location.replace("login.html?volver=" + encodeURIComponent(volver));
}

async function request(url, options, errors = {}) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error("No se pudo conectar con el servidor. Revisá la conexión y volvé a intentar.");
  }
  if (!response.ok) {
    const error = new Error(errors[response.status] || "El servidor no pudo completar la operación.");
    error.status = response.status;
    throw error;
  }
  if (response.headers.get("Content-Type")?.startsWith("image/")) return response.blob();
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

function postJson(url, data, errors) {
  return request(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
  }, errors);
}

export function registrarUsuario(username, email, password) {
  return postJson("/api/auth/register", { username, email, password }, {
    400: "Revisá los datos de registro.", 409: "El email o el nombre de usuario ya está registrado.",
    429: "Ya se envió un enlace a ese correo. Esperá un minuto antes de pedir otro.",
    503: "No pudimos enviar el correo. No se creó la cuenta. Volvé a intentar el registro."
  });
}

export function confirmarCorreo(token) {
  return postJson("/api/auth/confirm", { token }, {
    400: "El enlace ya se usó, venció o es inválido. Si todavía no confirmaste tu correo, volvé a registrarte.",
    409: "El email o el nombre de usuario ya está en uso. Iniciá sesión o volvé a registrarte con otros datos."
  });
}

export function reenviarConfirmacion(email, password) {
  return postJson("/api/auth/resend-confirmation", { email, password }, {
    401: "Revisá el email y la contraseña. Si ya pasaron 24 horas, volvé a registrarte.",
    429: "Esperá un minuto desde el último envío para pedir otro correo.",
    503: "No pudimos enviar el correo. Volvé a intentar."
  });
}

export async function iniciarSesion(email, password) {
  const auth = await postJson("/api/auth/login", { email, password }, {
    401: "Email o contraseña incorrectos.", 403: "Confirmá tu correo antes de iniciar sesión. Revisá también la carpeta de spam."
  });
  storeSession(auth);
}

export function cerrarSesion() {
  const auth = session();
  storeSession(null);
  if (auth) fetch("/api/auth/logout", { method: "POST", keepalive: true,
    headers: { Authorization: "Bearer " + auth.token } }).catch(() => {});
}

const renewals = new Map();
export async function authenticated(url, options = {}, errors = {}) {
  const auth = session();
  const expired = "La sesión venció. Volvé a iniciar sesión.";
  if (!auth) throw new Error(expired);
  if (auth.refreshToken !== initialSession) {
    syncSession();
    throw new Error("La sesión cambió en otra pestaña.");
  }
  const send = token => request(url, { ...options, headers: { ...options.headers, Authorization: "Bearer " + token } }, errors);
  try {
    return await send(auth.token);
  } catch (error) {
    if (error.status !== 401) throw error;
  }
  const current = session();
  if (!current || current.refreshToken !== auth.refreshToken) throw new Error(expired);
  if (current.token !== auth.token) return send(current.token);
  if (!renewals.has(auth.refreshToken)) {
    const renewal = request("/api/auth/refresh", {
      method: "POST", body: new URLSearchParams({ refreshToken: auth.refreshToken })
    }, { 401: expired, 403: expired }).finally(() => renewals.delete(auth.refreshToken));
    renewals.set(auth.refreshToken, renewal);
  }
  let renewed;
  try {
    renewed = await renewals.get(auth.refreshToken);
  } catch (error) {
    if ([401, 403].includes(error.status) && session()?.refreshToken === auth.refreshToken) {
      storeSession(null);
      irAlLogin();
    }
    throw error;
  }
  if (session()?.refreshToken !== auth.refreshToken) throw new Error(expired);
  storeSession(renewed);
  return send(renewed.token);
}

