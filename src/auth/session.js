export const SESSION = "mascotas.auth";

function session() {
  return JSON.parse(sessionStorage.getItem(SESSION) || "null");
}

export function usuarioActual() {
  const user = session()?.user;
  return user && { id: user.id, email: user.email, nombreUsuario: user.username, rol: user.role };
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
    503: "No pudimos enviar el correo. Volvé a intentar el registro."
  });
}

export function confirmarCorreo(token) {
  return postJson("/api/auth/confirm", { token }, {
    400: "El enlace ya se usó, venció o es inválido. Si todavía no confirmaste tu cuenta, pedí otro desde Iniciar sesión."
  });
}

export function reenviarConfirmacion(email, password) {
  return postJson("/api/auth/resend-confirmation", { email, password }, {
    401: "Email o contraseña incorrectos.",
    429: "Esperá un minuto desde el último envío para pedir otro correo.",
    503: "No pudimos enviar el correo. Volvé a intentar."
  });
}

export async function iniciarSesion(email, password) {
  const auth = await postJson("/api/auth/login", { email, password }, {
    401: "Email o contraseña incorrectos.", 403: "Confirmá tu correo antes de iniciar sesión. Revisá también la carpeta de spam."
  });
  sessionStorage.setItem(SESSION, JSON.stringify(auth));
}

export function cerrarSesion() {
  const auth = session();
  sessionStorage.removeItem(SESSION);
  if (auth) fetch("/api/auth/logout", { method: "POST", keepalive: true,
    headers: { Authorization: "Bearer " + auth.token } }).catch(() => {});
}

let renewal;
export async function authenticated(url, options = {}, errors = {}) {
  const auth = session();
  const expired = "La sesión venció. Volvé a iniciar sesión.";
  if (!auth) throw new Error(expired);
  const send = token => request(url, { ...options, headers: { ...options.headers, Authorization: "Bearer " + token } }, errors);
  try {
    return await send(auth.token);
  } catch (error) {
    if (error.status !== 401) throw error;
  }
  renewal ??= request("/api/auth/refresh", {
    method: "POST", body: new URLSearchParams({ refreshToken: auth.refreshToken })
  }, { 401: expired }).finally(() => { renewal = null; });
  let renewed;
  try {
    renewed = await renewal;
  } catch (error) {
    if (error.status === 401) sessionStorage.removeItem(SESSION);
    throw error;
  }
  if (session()?.refreshToken !== auth.refreshToken) throw new Error(expired);
  sessionStorage.setItem(SESSION, JSON.stringify(renewed));
  return send(renewed.token);
}

