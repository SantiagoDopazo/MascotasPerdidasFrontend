// Lógica de la página principal: leer filtros y mostrar publicaciones.
// escapar(), crearTarjeta() y activarBorrado() vienen de ui.js.

const grid = document.getElementById("pets-grid");
const contador = document.getElementById("results-count");
const inputTexto = document.getElementById("filtro-texto");
const selectTipo = document.getElementById("filtro-tipo");
const selectEstado = document.getElementById("filtro-estado");

let ultimaBusqueda = 0;

async function mostrarPublicaciones() {
  const filtros = {
    texto: inputTexto.value,
    tipo: selectTipo.value,
    estado: selectEstado.value
  };

  // Si se escribe rápido, puede llegar antes la respuesta de una búsqueda vieja:
  // sólo se muestra la última que se pidió
  const busqueda = ++ultimaBusqueda;
  const pets = await obtenerPublicaciones(filtros);
  if (busqueda !== ultimaBusqueda) return;
  contador.textContent = `${pets.length} publicación(es) encontrada(s)`;

  if (pets.length === 0) {
    grid.innerHTML = '<p class="empty-message">No se encontraron publicaciones.</p>';
    return;
  }
  // Con sesión, en las publicaciones propias (o todas si es admin) aparecen Editar / Eliminar
  const usuario = usuarioActual();
  grid.innerHTML = pets.map(pet => crearTarjeta(pet, usuario)).join("");
}

// Cada vez que cambia un filtro, se vuelve a buscar
inputTexto.addEventListener("input", mostrarPublicaciones);
selectTipo.addEventListener("change", mostrarPublicaciones);
selectEstado.addEventListener("change", mostrarPublicaciones);

activarBorrado(grid, mostrarPublicaciones);

// Carga inicial
mostrarPublicaciones();
