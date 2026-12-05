// Procesamiento de fotos ANTES de mandarlas al backend (acordado con el equipo):
//
//  1. El usuario puede subir la foto en el formato que quiera (PNG, WEBP, GIF,
//     BMP, AVIF, HEIC de iPhone, etc.) y la convertimos a JPG de verdad: se
//     decodifica la imagen y se vuelve a codificar como JPEG (no es sólo
//     cambiarle la extensión).
//  2. Se comprime hasta que pese como máximo PESO_MAXIMO_MB.
//  3. Se eliminan los metadatos (fecha, ubicación GPS, modelo de cámara, etc.):
//     al redibujar la imagen en un <canvas> sólo se copian los píxeles, así que
//     el JPG que sale no lleva nada de EXIF. La rotación sí se respeta, porque
//     el navegador la aplica al dibujar.
//
// Uso:  const jpg = await convertirAJpg(archivo);   // -> Blob "image/jpeg"

const PESO_MAXIMO_MB = 10;    // peso máximo de cada foto ya convertida
const LADO_MAXIMO_PX = 1920;  // si es más grande, se achica (sobra para verla y para la IA)
const CALIDAD_INICIAL = 0.85; // calidad JPEG (0 a 1); si pesa de más, se va bajando

// Librería para HEIC/HEIF (fotos de iPhone), que Chrome y Firefox no saben abrir.
// Se descarga sólo si el usuario sube una foto así.
const URL_HEIC2ANY = "https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js";

function esImagen(archivo) {
  return archivo.type.startsWith("image/") || esHeic(archivo);
}

function esHeic(archivo) {
  return /image\/hei[cf]/.test(archivo.type) || /\.hei[cf]$/i.test(archivo.name);
}

// ---------------------------------------------------------

export async function convertirAJpg(archivo) {
  if (!esImagen(archivo)) {
    throw new Error(`"${archivo.name}" no es una imagen.`);
  }

  let imagen;
  try {
    imagen = await cargarImagen(archivo);
  } catch {
    // Si el navegador no la sabe abrir y es HEIC, la pasamos por la librería
    if (!esHeic(archivo)) throw new Error(`No se pudo abrir "${archivo.name}".`);
    imagen = await cargarImagen(await heicAJpg(archivo));
  }

  // Achicar si es muy grande, manteniendo la proporción
  let escala = Math.min(1, LADO_MAXIMO_PX / Math.max(imagen.width, imagen.height));
  let calidad = CALIDAD_INICIAL;
  const pesoMaximo = PESO_MAXIMO_MB * 1024 * 1024;

  // Comprimir: primero baja la calidad, si no alcanza achica la imagen
  for (let intento = 0; intento < 10; intento++) {
    const jpg = await dibujarComoJpg(imagen, escala, calidad);
    if (jpg.size <= pesoMaximo) return jpg;
    if (calidad > 0.55) calidad -= 0.1;
    else escala *= 0.75;
  }
  throw new Error(`No se pudo comprimir "${archivo.name}" por debajo de ${PESO_MAXIMO_MB} MB.`);
}

// Abre el archivo como <img> (el navegador decodifica el formato)
function cargarImagen(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo abrir la imagen."));
    };
    img.src = url;
  });
}

// Dibuja la imagen en un canvas y la exporta como JPEG (acá se pierden los metadatos)
function dibujarComoJpg(imagen, escala, calidad) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(imagen.width * escala));
  canvas.height = Math.max(1, Math.round(imagen.height * escala));

  const ctx = canvas.getContext("2d");
  // JPG no tiene transparencia: el fondo transparente de un PNG quedaría negro, lo pintamos de blanco
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error("No se pudo convertir la imagen."))),
      "image/jpeg",
      calidad
    );
  });
}

// ---------------------------------------------------------
// HEIC -> JPG con la librería heic2any (se carga una sola vez, cuando hace falta)
// ---------------------------------------------------------
let cargaHeic2any = null;

function cargarHeic2any() {
  if (!cargaHeic2any) {
    cargaHeic2any = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = URL_HEIC2ANY;
      script.onload = resolve;
      script.onerror = () => {
        cargaHeic2any = null; // permite reintentar
        reject(new Error("No se pudo cargar el conversor de fotos HEIC. Revisá tu conexión."));
      };
      document.head.appendChild(script);
    });
  }
  return cargaHeic2any;
}

async function heicAJpg(archivo) {
  await cargarHeic2any();
  try {
    const resultado = await heic2any({ blob: archivo, toType: "image/jpeg", quality: CALIDAD_INICIAL });
    return Array.isArray(resultado) ? resultado[0] : resultado; // si es HEIC animado, la primera imagen
  } catch {
    throw new Error(`No se pudo convertir "${archivo.name}".`);
  }
}

