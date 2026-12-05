// Capa de comunicación con el backend.
//
// TODAS las páginas piden datos a través de estas funciones. Hoy simulan el
// backend con localStorage; cuando el Controller tenga los endpoints, sólo hay
// que reemplazar el cuerpo de cada función por un fetch() y el resto del
// frontend no cambia.
//
// Convención: si algo sale mal, la función lanza un Error con un mensaje
// pensado para mostrarle al usuario.

// ---------------------------------------------------------
// Almacenamiento simulado
// ---------------------------------------------------------
function leerDatos(clave) {
  return JSON.parse(localStorage.getItem(clave) || "null");
}

function guardarDatos(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch (err) {
    // localStorage tiene ~5 MB, se puede llenar con muchas fotos
    throw new Error("No hay más espacio en el modo de prueba. Borrá alguna publicación o usá menos fotos.");
  }
}

// Si cambia la forma de los datos de prueba, subir este número para que se reinicien
const VERSION_DATOS = 2;
if (leerDatos("versionDatos") !== VERSION_DATOS) {
  ["usuarios", "publicaciones", "sesion"].forEach(clave => localStorage.removeItem(clave));
  guardarDatos("versionDatos", VERSION_DATOS);
}

// La primera vez carga los datos de mockData.js
if (!leerDatos("usuarios")) guardarDatos("usuarios", MOCK_USUARIOS);
if (!leerDatos("publicaciones")) guardarDatos("publicaciones", MOCK_PUBLICACIONES);

// Simula la demora de la red para que se vean los estados de "cargando"
function esperarRed() {
  return new Promise(resolve => setTimeout(resolve, 250));
}

function generarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Nunca devolvemos la contraseña al resto del frontend
function sinPassword(usuario) {
  const { password, ...resto } = usuario;
  return resto;
}

// ---------------------------------------------------------
// Sesión y cuenta
// ---------------------------------------------------------

// Devuelve el usuario logueado o null si es visitante (sincrónica, para el navbar).
// Con backend real: se guardaría el token y los datos que devuelve el login.
function usuarioActual() {
  const sesion = leerDatos("sesion");
  if (!sesion) return null;
  const usuario = leerDatos("usuarios").find(u => u.id === sesion.id);
  return usuario ? sinPassword(usuario) : null;
}

async function registrarUsuario(email, password) {
  // Backend: POST /api/usuarios  { email, password }
  await esperarRed();
  const usuarios = leerDatos("usuarios");
  if (usuarios.some(u => u.email === email)) {
    throw new Error("Ya existe una cuenta con ese email.");
  }
  const nuevo = {
    id: generarId(),
    email,
    password, // sólo en la simulación; el backend la guarda hasheada
    nombreUsuario: email.split("@")[0],
    rol: "usuario"
  };
  usuarios.push(nuevo);
  guardarDatos("usuarios", usuarios);
  return sinPassword(nuevo);
}

async function iniciarSesion(email, password) {
  // Backend: POST /api/auth/login  { email, password }  -> token
  await esperarRed();
  const usuario = leerDatos("usuarios").find(u => u.email === email && u.password === password);
  if (!usuario) {
    throw new Error("Email o contraseña incorrectos.");
  }
  guardarDatos("sesion", { id: usuario.id });
  return sinPassword(usuario);
}

function cerrarSesion() {
  // Backend: borrar el token guardado (y opcionalmente POST /api/auth/logout)
  localStorage.removeItem("sesion");
}

async function actualizarNombreUsuario(nombreUsuario) {
  // Backend: PATCH /api/usuarios/me  { nombreUsuario }
  await esperarRed();
  const actual = usuarioActual();
  if (!actual) throw new Error("Tenés que iniciar sesión.");

  const usuarios = leerDatos("usuarios");
  if (usuarios.some(u => u.id !== actual.id && u.nombreUsuario.toLowerCase() === nombreUsuario.toLowerCase())) {
    throw new Error("Ese nombre de usuario ya está en uso.");
  }
  const usuario = usuarios.find(u => u.id === actual.id);
  usuario.nombreUsuario = nombreUsuario;
  guardarDatos("usuarios", usuarios);
  return sinPassword(usuario);
}

async function borrarCuenta() {
  // Backend: DELETE /api/usuarios/me
  await esperarRed();
  const actual = usuarioActual();
  if (!actual) throw new Error("Tenés que iniciar sesión.");

  guardarDatos("usuarios", leerDatos("usuarios").filter(u => u.id !== actual.id));
  // Al borrar la cuenta se borran también sus publicaciones
  guardarDatos("publicaciones", leerDatos("publicaciones").filter(p => p.autorId !== actual.id));
  cerrarSesion();
}

// ---------------------------------------------------------
// Publicaciones
// ---------------------------------------------------------

// ¿El usuario puede editar/borrar esta publicación? (dueño o admin)
// El backend (Middleware) lo valida igual; esto es sólo para mostrar u ocultar botones.
function puedeEditar(publicacion, usuario) {
  return Boolean(usuario) && (usuario.rol === "admin" || publicacion.autorId === usuario.id);
}

async function obtenerPublicaciones(filtros = {}) {
  // Backend: GET /api/publicaciones?texto=&tipo=&estado=&page=&size=
  await esperarRed();
  const texto = (filtros.texto || "").trim().toLowerCase();

  return leerDatos("publicaciones")
    .filter(p => !filtros.tipo || p.tipo === filtros.tipo)
    .filter(p => !filtros.estado || p.estado === filtros.estado)
    .filter(p => !texto || `${p.nombre} ${p.zona} ${p.descripcion}`.toLowerCase().includes(texto))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

async function obtenerPublicacion(id) {
  // Backend: GET /api/publicaciones/:id
  await esperarRed();
  const publicacion = leerDatos("publicaciones").find(p => p.id === id);
  if (!publicacion) throw new Error("La publicación no existe o fue borrada.");
  return publicacion;
}

async function obtenerMisPublicaciones() {
  // Backend: GET /api/usuarios/me/publicaciones
  await esperarRed();
  const actual = usuarioActual();
  if (!actual) throw new Error("Tenés que iniciar sesión.");
  return leerDatos("publicaciones")
    .filter(p => p.autorId === actual.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// En datos.fotos cada elemento es:
//  - un Blob JPG (foto nueva, ya convertida y sin metadatos por fotos.js), o
//  - un string con la URL de una foto que ya estaba guardada (al editar).
//
// Con backend real se mandaría como multipart/form-data, por ejemplo:
//   const body = new FormData();
//   body.append("datos", JSON.stringify({ nombre, tipo, estado, zona, descripcion, fotosQueQuedan }));
//   fotosNuevas.forEach((jpg, i) => body.append("fotos", jpg, `foto-${i + 1}.jpg`));
//   await fetch("/api/publicaciones", { method: "POST", body, headers: { Authorization: ... } });
// (el formato exacto hay que acordarlo con Fran)

// SÓLO PARA LA SIMULACIÓN: localStorage tiene ~5 MB, así que guardamos una copia
// chica de cada foto como texto (data URL). Al backend real van los JPG completos.
async function fotosParaSimulacion(fotos) {
  return Promise.all(fotos.map(async (foto) => {
    if (typeof foto === "string") return foto;
    const imagen = await createImageBitmap(foto);
    const escala = Math.min(1, 800 / Math.max(imagen.width, imagen.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(imagen.width * escala);
    canvas.height = Math.round(imagen.height * escala);
    canvas.getContext("2d").drawImage(imagen, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.7);
  }));
}

// datos: { nombre, tipo, estado, zona, descripcion, fotos: [Blob | url, ...] }
async function crearPublicacion(datos) {
  // Backend: POST /api/publicaciones  (multipart/form-data con las fotos, ver arriba)
  await esperarRed();
  const actual = usuarioActual();
  if (!actual) throw new Error("Tenés que iniciar sesión para publicar.");

  const nueva = {
    ...datos,
    fotos: await fotosParaSimulacion(datos.fotos),
    id: generarId(),
    autorId: actual.id,
    fecha: new Date().toISOString()
  };
  const publicaciones = leerDatos("publicaciones");
  publicaciones.push(nueva);
  guardarDatos("publicaciones", publicaciones);
  return nueva;
}

async function actualizarPublicacion(id, datos) {
  // Backend: PUT /api/publicaciones/:id  (multipart/form-data, igual que al crear)
  await esperarRed();
  const publicaciones = leerDatos("publicaciones");
  const publicacion = publicaciones.find(p => p.id === id);
  if (!publicacion) throw new Error("La publicación no existe o fue borrada.");
  if (!puedeEditar(publicacion, usuarioActual())) {
    throw new Error("No tenés permiso para editar esta publicación.");
  }
  Object.assign(publicacion, datos, { fotos: await fotosParaSimulacion(datos.fotos) });
  guardarDatos("publicaciones", publicaciones);
  return publicacion;
}

async function borrarPublicacion(id) {
  // Backend: DELETE /api/publicaciones/:id
  await esperarRed();
  const publicaciones = leerDatos("publicaciones");
  const publicacion = publicaciones.find(p => p.id === id);
  if (!publicacion) throw new Error("La publicación no existe o fue borrada.");
  if (!puedeEditar(publicacion, usuarioActual())) {
    throw new Error("No tenés permiso para borrar esta publicación.");
  }
  guardarDatos("publicaciones", publicaciones.filter(p => p.id !== id));
}
