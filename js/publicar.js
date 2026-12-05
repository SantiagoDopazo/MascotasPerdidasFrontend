// Página para crear una publicación, o editarla si la URL trae ?id=...

const usuarioLogueado = requerirSesion();

const form = document.getElementById("form-publicacion");
const btnEnviar = document.getElementById("btn-enviar");
const btnEliminar = document.getElementById("btn-eliminar");
const inputFotos = document.getElementById("input-fotos");
const uploader = document.getElementById("photo-uploader");
const gridFotos = document.getElementById("photo-grid");
const descripcion = document.getElementById("descripcion");

const idEdicion = new URLSearchParams(location.search).get("id");

// Máximo de fotos por publicación (acordado con el equipo).
// La conversión a JPG, la compresión y el borrado de metadatos están en fotos.js.
const MAX_FOTOS = 10;

// Cada foto es { archivo, src }:
//  - foto nueva:      archivo = Blob JPG ya convertido, src = URL temporal para la miniatura
//  - foto ya guardada (modo edición): archivo = null, src = URL que vino del backend
let fotos = [];
let fotosProcesando = 0; // cuántas se están convirtiendo en este momento

// ---------------------------------------------------------
// Fotos: elegir, arrastrar, previsualizar y quitar
// ---------------------------------------------------------
async function agregarFotos(archivos) {
  mostrarError("fotos", "");
  const errores = [];

  const lugaresLibres = MAX_FOTOS - fotos.length - fotosProcesando;
  if (archivos.length > lugaresLibres) {
    errores.push(`Máximo ${MAX_FOTOS} fotos por publicación: se agregaron sólo ${Math.max(0, lugaresLibres)}.`);
    archivos = archivos.slice(0, Math.max(0, lugaresLibres));
  }

  // Se convierten todas a la vez; cada una aparece apenas está lista
  fotosProcesando += archivos.length;
  renderFotos();

  await Promise.all(archivos.map(async (archivo) => {
    try {
      const jpg = await convertirAJpg(archivo);
      fotos.push({ archivo: jpg, src: URL.createObjectURL(jpg) });
    } catch (err) {
      errores.push(err.message);
    } finally {
      fotosProcesando--;
      renderFotos();
    }
  }));

  if (errores.length) mostrarError("fotos", errores.join(" "));
}

function quitarFoto(indice) {
  const [quitada] = fotos.splice(indice, 1);
  if (quitada.archivo) URL.revokeObjectURL(quitada.src); // libera la memoria de la miniatura
  renderFotos();
}

function renderFotos() {
  const miniaturas = fotos.map((foto, i) => `
    <div class="photo-item">
      <img src="${escapar(foto.src)}" alt="Foto ${i + 1}">
      ${i === 0 ? '<span class="photo-cover">Portada</span>' : ""}
      <button type="button" class="photo-remove" data-quitar="${i}" aria-label="Quitar foto ${i + 1}">×</button>
    </div>
  `).join("");

  const cargando = '<div class="photo-item photo-loading"><span class="spinner"></span></div>'.repeat(fotosProcesando);

  const total = fotos.length + fotosProcesando;
  const botonAgregar = total < MAX_FOTOS
    ? `<button type="button" class="photo-add" id="btn-agregar-foto">
         <span class="photo-add-icon">📷</span>
         <span>${total ? "Agregar más" : "Elegí o arrastrá fotos"}</span>
         <small>${total} / ${MAX_FOTOS}</small>
       </button>`
    : "";

  gridFotos.innerHTML = miniaturas + cargando + botonAgregar;

  // No se puede enviar mientras se están convirtiendo fotos
  btnEnviar.disabled = fotosProcesando > 0;
}

gridFotos.addEventListener("click", (e) => {
  if (e.target.closest("#btn-agregar-foto")) {
    inputFotos.click();
    return;
  }
  const quitar = e.target.closest("[data-quitar]");
  if (quitar) quitarFoto(Number(quitar.dataset.quitar));
});

inputFotos.addEventListener("change", () => {
  agregarFotos([...inputFotos.files]);
  inputFotos.value = ""; // permite volver a elegir la misma foto
});

// Arrastrar y soltar
["dragenter", "dragover"].forEach(evento =>
  uploader.addEventListener(evento, (e) => {
    e.preventDefault();
    uploader.classList.add("photo-uploader-activo");
  })
);
["dragleave", "drop"].forEach(evento =>
  uploader.addEventListener(evento, (e) => {
    e.preventDefault();
    uploader.classList.remove("photo-uploader-activo");
  })
);
uploader.addEventListener("drop", (e) => agregarFotos([...e.dataTransfer.files]));

// ---------------------------------------------------------
// Textos que cambian según "perdido" / "encontrado"
// ---------------------------------------------------------
function actualizarSegunEstado() {
  const encontrado = form.estado.value === "encontrado";
  document.getElementById("nombre-opcional").hidden = !encontrado;
  document.getElementById("nombre").placeholder = encontrado ? "Si tiene chapita o no lo sabés, dejalo vacío" : "Ej: Toby";
  document.getElementById("zona-label").textContent = encontrado ? "¿Dónde la encontraste?" : "¿Dónde se perdió?";
}

form.querySelectorAll('input[name="estado"]').forEach(radio =>
  radio.addEventListener("change", actualizarSegunEstado)
);

function actualizarContador() {
  document.getElementById("contador-descripcion").textContent = `${descripcion.value.length} / 500`;
}
descripcion.addEventListener("input", actualizarContador);

// ---------------------------------------------------------
// Validación y envío
// ---------------------------------------------------------
function mostrarError(campo, mensaje) {
  document.getElementById(`error-${campo}`).textContent = mensaje;
  const input = document.getElementById(campo);
  if (input) input.classList.toggle("input-error", Boolean(mensaje));
}

function leerFormulario() {
  return {
    estado: form.estado.value,
    tipo: form.tipo.value,
    nombre: form.nombre.value.trim(),
    zona: form.zona.value.trim(),
    descripcion: form.descripcion.value.trim(),
    // Fotos nuevas como Blob JPG; las que ya estaban guardadas, como su URL
    fotos: fotos.map(foto => foto.archivo || foto.src)
  };
}

function validar(datos) {
  const errores = {
    nombre: datos.estado === "perdido" && !datos.nombre ? "Ingresá el nombre de tu mascota." : "",
    zona: !datos.zona ? "Indicá la zona." : "",
    descripcion: datos.descripcion.length < 10 ? "Contá un poco más (mínimo 10 caracteres)." : "",
    fotos: datos.fotos.length === 0 ? "Subí al menos una foto." : ""
  };
  Object.entries(errores).forEach(([campo, msg]) => mostrarError(campo, msg));

  // Lleva la pantalla al primer error
  const primero = Object.keys(errores).find(campo => errores[campo]);
  if (primero) {
    const destino = primero === "fotos" ? uploader : document.getElementById(primero);
    destino.scrollIntoView({ behavior: "smooth", block: "center" });
    if (primero !== "fotos") destino.focus({ preventScroll: true });
  }
  return !primero;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const mensaje = document.getElementById("form-message");
  mensaje.textContent = "";

  const datos = leerFormulario();
  if (!validar(datos)) return;
  if (!datos.nombre) datos.nombre = "Sin nombre";

  const textoOriginal = btnEnviar.textContent;
  btnEnviar.disabled = true;
  btnEnviar.textContent = idEdicion ? "Guardando..." : "Publicando...";

  try {
    if (idEdicion) {
      await actualizarPublicacion(idEdicion, datos);
      avisarAlCargar("Publicación actualizada.");
    } else {
      await crearPublicacion(datos);
      avisarAlCargar("¡Publicación creada! 🐾");
    }
    location.href = "perfil.html";
  } catch (err) {
    mensaje.className = "form-message form-message-error";
    mensaje.textContent = err.message;
    btnEnviar.disabled = false;
    btnEnviar.textContent = textoOriginal;
  }
});

btnEliminar.addEventListener("click", async () => {
  const ok = await confirmar({
    titulo: "¿Eliminar publicación?",
    mensaje: "Se va a borrar la publicación con todas sus fotos. Esta acción no se puede deshacer.",
    textoBoton: "Eliminar"
  });
  if (!ok) return;

  btnEliminar.disabled = true;
  try {
    await borrarPublicacion(idEdicion);
    avisarAlCargar("Publicación eliminada.");
    location.href = "perfil.html";
  } catch (err) {
    btnEliminar.disabled = false;
    mostrarAviso(err.message, "error");
  }
});

// ---------------------------------------------------------
// Modo edición: carga los datos de la publicación
// ---------------------------------------------------------
function mostrarErrorPagina(texto) {
  form.hidden = true;
  document.getElementById("estado-error").hidden = false;
  document.getElementById("estado-error-texto").textContent = texto;
}

async function cargarParaEditar() {
  document.getElementById("titulo-pagina").textContent = "Editar publicación";
  document.getElementById("subtitulo-pagina").textContent = "Actualizá la información, agregá o quitá fotos.";
  document.title = "Editar publicación | Mascotas Perdidas";
  btnEnviar.textContent = "Guardar cambios";
  btnEliminar.hidden = false;
  form.classList.add("cargando");

  try {
    const pub = await obtenerPublicacion(idEdicion);
    if (!puedeEditar(pub, usuarioLogueado)) {
      mostrarErrorPagina("No podés editar esta publicación porque no es tuya.");
      return;
    }
    form.estado.value = pub.estado;
    form.tipo.value = pub.tipo;
    form.nombre.value = pub.nombre === "Sin nombre" ? "" : pub.nombre;
    form.zona.value = pub.zona;
    form.descripcion.value = pub.descripcion;
    fotos = (pub.fotos || []).map(src => ({ archivo: null, src }));
  } catch (err) {
    mostrarErrorPagina(err.message);
  } finally {
    form.classList.remove("cargando");
    actualizarSegunEstado();
    actualizarContador();
    renderFotos();
  }
}

// ---------------------------------------------------------
if (usuarioLogueado) {
  renderFotos();
  actualizarSegunEstado();
  if (idEdicion) cargarParaEditar();
}
