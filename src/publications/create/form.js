import { emailLink, phoneForCountry } from "../contact.js";
import { crearPublicacion } from "../user-api.js";
import { borradoresDe, marcarPublicado } from "../drafts.js";
import { avisarAlCargar, escapar, requerirSesion } from "../../shared/ui.js";
import { mountPublicationDate } from "./form-date.jsx";
import { mountFormZone } from "./form-zone.jsx";
import { initLocationPicker } from "./location-picker.js";
import { convertirAJpg } from "./photos.js";

// Alta pública y recuperación de avisos guardados en este navegador.

const usuarioLogueado = requerirSesion();

const form = document.getElementById("form-publicacion");
const btnEnviar = document.getElementById("btn-enviar");

const inputFotos = document.getElementById("input-fotos");
const uploader = document.getElementById("photo-uploader");
const gridFotos = document.getElementById("photo-grid");
const descripcion = document.getElementById("descripcion");

const params = new URLSearchParams(location.search);
const draftId = params.get("borrador") || params.get("id");
const maxDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
let enviando = false;
let locationPoint = null;
let locationReady = false;

// Máximo de fotos por publicación (acordado con el equipo).
// La conversión a JPG, la compresión y el borrado de metadatos están en photos.js.
const MAX_FOTOS = 10;

let fotos = [];
let siguienteOrden = 0;
const MAX_CONCURRENT_CONVERSIONS = 2;
const photoQueue = [];
let activeConversions = 0;
let photoErrors = [];

function pendingPhotoCount() {
  return activeConversions + photoQueue.length;
}

// ---------------------------------------------------------
// Fotos: elegir, arrastrar, previsualizar y quitar
// ---------------------------------------------------------
function agregarFotos(archivos) {
  if (pendingPhotoCount() === 0) photoErrors = [];
  const lugaresLibres = MAX_FOTOS - fotos.length - pendingPhotoCount();
  if (archivos.length > lugaresLibres) {
    photoErrors.push(`Máximo ${MAX_FOTOS} fotos por publicación: se agregaron sólo ${lugaresLibres}.`);
  }
  for (const archivo of archivos.slice(0, lugaresLibres)) {
    photoQueue.push({ archivo, orden: siguienteOrden++ });
  }
  mostrarError("fotos", photoErrors.join(" "));
  processPhotoQueue();
}

function processPhotoQueue() {
  while (photoQueue.length && activeConversions < MAX_CONCURRENT_CONVERSIONS) {
    convertPhoto(photoQueue.shift());
  }
  renderFotos();
}

async function convertPhoto({ archivo, orden }) {
  activeConversions++;
  try {
    const jpg = await convertirAJpg(archivo);
    fotos.push({ archivo: jpg, src: URL.createObjectURL(jpg), orden });
    fotos.sort((a, b) => a.orden - b.orden);
  } catch (err) {
    photoErrors.push(err.message);
    mostrarError("fotos", photoErrors.join(" "));
  } finally {
    activeConversions--;
    processPhotoQueue();
  }
}

function quitarFoto(indice) {
  const [quitada] = fotos.splice(indice, 1);
  if (quitada.archivo) URL.revokeObjectURL(quitada.src); // libera la memoria de la miniatura
  renderFotos();
}

function renderFotos() {
  const foco = gridFotos.contains(document.activeElement) ? document.activeElement : null;
  const miniaturas = fotos.map((foto, i) => `
    <div class="photo-item">
      <img src="${escapar(foto.src)}" alt="Foto ${i + 1}">
      ${i === 0 ? '<span class="photo-cover">Portada</span>' : ""}
      <button type="button" class="photo-remove" data-quitar="${i}" aria-label="Quitar foto ${i + 1}">×</button>
    </div>
  `).join("");

  const cargando = '<div class="photo-item skeleton" aria-hidden="true"></div>'.repeat(pendingPhotoCount());

  const total = fotos.length + pendingPhotoCount();
  const botonAgregar = total < MAX_FOTOS
    ? `<button type="button" class="photo-add" id="btn-agregar-foto" aria-describedby="error-fotos">
         <span>${total ? "Agregar más" : "Elegí o arrastrá fotos"}</span>
         <small>${total} / ${MAX_FOTOS}</small>
       </button>`
    : "";

  gridFotos.setAttribute("aria-busy", String(pendingPhotoCount() > 0));
  gridFotos.innerHTML = miniaturas + cargando + botonAgregar;
  if (foco) {
    const botones = gridFotos.querySelectorAll(".photo-remove");
    const siguiente = botones[foco.dataset.quitar] || document.getElementById("btn-agregar-foto") || botones[0];
    siguiente?.focus({ preventScroll: true });
  }

  // No se puede enviar mientras se están convirtiendo fotos
  btnEnviar.disabled = enviando || pendingPhotoCount() > 0;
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
  document.getElementById("nombre").placeholder = encontrado ? "Si lo conocés" : "Ej: Toby";
  form.nombre.required = !encontrado;
  if (encontrado) mostrarError("nombre", "");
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
  const input = document.getElementById(campo === "fotos" ? "btn-agregar-foto" : campo);
  if (input) {
    input.classList.toggle("input-error", Boolean(mensaje));
    input.setAttribute("aria-invalid", String(Boolean(mensaje)));
  }
}

function leerFormulario() {
  return {
    estado: form.estado.value,
    tipo: form.tipo.value,
    nombre: form.nombre.value.trim(),
    zoneId: form.elements.zoneId.value || null,
    descripcion: form.descripcion.value.trim(),
    fotos: fotos.map(foto => foto.archivo)
  };
}

function numeroDeContacto() {
  const country = form.elements.contactCountry.selectedOptions[0];
  return phoneForCountry(form.elements.contactPhone.value, country.value, country.dataset.prefix);
}

const validaciones = {
  nombre: () => form.nombre.required && !form.nombre.value.trim() ? "Ingresá el nombre de tu mascota." : "",
  tamano: () => form.tamano.value ? "" : "Elegí el tamaño de la mascota.",
  colores: () => form.colores.value.trim() ? "" : "Indicá los colores de la mascota.",
  descripcion: () => descripcion.value.trim().length < descripcion.minLength ? `Escribí al menos ${descripcion.minLength} caracteres.` : "",
  fecha: () => {
    const fecha = form.elements.fecha.value;
    if (!fecha) return "Elegí la fecha del hecho.";
    return fecha > maxDate ? "Elegí hoy o una fecha anterior." : "";
  },
  ubicacion: () => !locationPoint ? "Marcá en el mapa el lugar del hecho." :
    locationReady ? "" : "Esperá a que se identifique la zona o reintentá la consulta.",
  fotos: () => fotos.length ? "" : "Subí al menos una foto.",
  contactPhone: () => form.elements.contactPhone.value.trim() && !numeroDeContacto() ? "Revisá el número y el país seleccionado." : "",
  contactEmail: () => {
    const email = form.elements.contactEmail;
    return email.value && (!email.validity.valid || !emailLink(email.value)) ? "Ingresá un email válido." : "";
  }
};

form.addEventListener("input", event => {
  const campo = event.target.id === "contactCountry" ? form.elements.contactPhone : event.target;
  if (campo.getAttribute("aria-invalid") === "true" && Object.hasOwn(validaciones, campo.id)) {
    mostrarError(campo.id, validaciones[campo.id]());
  }
});

function validar() {
  for (const [campo, mensaje] of Object.entries(validaciones)) mostrarError(campo, mensaje());
  const primero = form.querySelector('[aria-invalid="true"]');
  primero?.focus({ preventScroll: true });
  primero?.scrollIntoView({ block: "center" });
  return !primero;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const mensaje = document.getElementById("form-message");
  mensaje.textContent = "";

  if (enviando || pendingPhotoCount() || !validar() || !form.reportValidity()) return;
  const datos = leerFormulario();
  if (!datos.nombre) datos.nombre = "Sin nombre";

  const publication = {
    species: datos.tipo === "perro" ? "DOG" : "CAT",
    type: datos.estado === "perdido" ? "LOST" : "FOUND",
    title: datos.nombre, zoneId: datos.zoneId, description: datos.descripcion,
    date: form.elements.fecha.value, size: form.tamano.value, colors: form.colores.value.trim(),
    contactPhone: numeroDeContacto(),
    contactEmail: form.elements.contactEmail.value.trim() || null,
    contactPublic: form.elements.contactVisibility.value === "public",
    distinctiveMarks: form.marcas.value.trim(), ...locationPoint
  };
  enviando = true;
  btnEnviar.disabled = true;
  btnEnviar.textContent = "Publicando...";
  try {
    const result = await crearPublicacion(publication, datos.fotos);
    if (draftId) {
      try { marcarPublicado(draftId, result.id); } catch { /* La copia local puede quedar sin marcar. */ }
    }
    avisarAlCargar("¡Publicación creada!");
    location.replace("detalle.html?id=" + encodeURIComponent(result.id));
  } catch (err) {
    mensaje.className = "form-message form-message-error";
    mensaje.textContent = err.message;
    enviando = false;
    btnEnviar.disabled = false;
    btnEnviar.textContent = "Publicar";
  }
});

async function cargarBorrador(draft) {
  if (!draft) {
    form.hidden = true;
    document.getElementById("estado-error").hidden = false;
    document.getElementById("estado-error-texto").textContent = "No encontramos este borrador en tu cuenta y navegador.";
    return;
  }
  form.estado.value = draft.estado;
  form.tipo.value = draft.tipo;
  form.nombre.value = draft.nombre;
  form.descripcion.value = draft.descripcion;
  document.getElementById("subtitulo-pagina").textContent = "Revisá tu aviso guardado y completá los datos del hecho.";
  actualizarContador();
  actualizarSegunEstado();
  const saved = (draft.fotos || []).filter(url => typeof url === "string" && url.startsWith("data:image/jpeg;base64,"));
  try {
    const images = await Promise.all(saved.map(async url => (await fetch(url)).blob()));
    agregarFotos(images);
  } catch {
    mostrarError("fotos", "No se pudieron recuperar las fotos. Podés volver a elegirlas.");
  }
}

if (usuarioLogueado) {
  mountPublicationDate(document.getElementById("publication-date"), maxDate, () => mostrarError("fecha", ""));

  renderFotos();
  actualizarSegunEstado();
  const draft = draftId && borradoresDe(usuarioLogueado.email).find(p => p.id === draftId);
  const resolvePoint = mountFormZone(document.getElementById("zone-picker"), draft?.zona || "", ready => {
    locationReady = ready;
    mostrarError("ubicacion", "");
  });
  initLocationPicker(point => {
    locationPoint = point;
    resolvePoint.update(point);
  }, goTo => resolvePoint.enableSearch(place => {
    goTo(place);
    locationPoint = null;
    resolvePoint.update(null);
  }));
  if (draftId) cargarBorrador(draft);
}

