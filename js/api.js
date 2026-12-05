const SESSION = "mascotas.auth";
const endpoint = "/api/user/publications";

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
  return response.status === 204 ? null : response.json();
}

function postJson(url, data, errors) {
  return request(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
  }, errors);
}

export function registrarUsuario(username, email, password) {
  return postJson("/api/auth/register", { username, email, password }, {
    400: "Revisá los datos de registro.", 409: "El email o el nombre de usuario ya está registrado."
  });
}

export async function iniciarSesion(email, password) {
  const auth = await postJson("/api/auth/login", { email, password }, { 401: "Email o contraseña incorrectos." });
  sessionStorage.setItem(SESSION, JSON.stringify(auth));
}

export function cerrarSesion() {
  const auth = session();
  sessionStorage.removeItem(SESSION);
  if (auth) fetch("/api/auth/logout", { method: "POST", keepalive: true,
    headers: { Authorization: "Bearer " + auth.token } }).catch(() => {});
}

let renewal;
async function authenticated(url, options = {}) {
  const auth = session();
  const expired = "La sesión venció. Volvé a iniciar sesión.";
  if (!auth) throw new Error(expired);
  const send = token => request(url, { ...options, headers: { Authorization: "Bearer " + token } },
    { 400: "Revisá los datos y el formato de las fotos.", 413: "Las fotos superan el tamaño permitido." });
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

export function obtenerMisPublicaciones(page = 0) {
  return authenticated(endpoint + "?page=" + page);
}

export function closePublication(id) {
  return authenticated(endpoint + "/" + encodeURIComponent(id) + "/close", { method: "POST" });
}

export function crearPublicacion(publication, photos) {
  const body = new FormData();
  body.append("publication", new Blob([JSON.stringify(publication)], { type: "application/json" }));
  photos.forEach((photo, i) => body.append("photos", photo, "foto-" + (i + 1) + ".jpg"));
  return authenticated(endpoint, { method: "POST", body });
}

