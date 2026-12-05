// Datos de prueba mientras no exista el backend.
// Se cargan en localStorage la primera vez que se abre la página (ver api.js).

export const MOCK_USUARIOS = [
  { id: "u1", email: "demo@mascotas.com", password: "demo1234", nombreUsuario: "demo", rol: "usuario" },
  { id: "u2", email: "admin@mascotas.com", password: "admin1234", nombreUsuario: "admin", rol: "admin" }
];

export const MOCK_PUBLICACIONES = [
  {
    id: "p1", autorId: "u1", nombre: "Toby", tipo: "perro", estado: "perdido",
    zona: "Palermo, CABA",
    descripcion: "Caniche blanco, collar rojo. Se escapó cerca de Plaza Italia. Es muy amigable.",
    fotos: [], fecha: "2026-11-28T15:00:00.000Z"
  },
  {
    id: "p2", autorId: "u2", nombre: "Mishi", tipo: "gato", estado: "perdido",
    zona: "Caballito, CABA",
    descripcion: "Gata atigrada gris, ojos verdes. Tiene una mancha blanca en el pecho.",
    fotos: [], fecha: "2026-11-27T10:30:00.000Z"
  },
  {
    id: "p3", autorId: "u1", nombre: "Sin nombre", tipo: "perro", estado: "encontrado",
    zona: "Almagro, CABA",
    descripcion: "Perro mestizo marrón, tamaño mediano. Lo encontré en Av. Rivadavia y Medrano.",
    fotos: [], fecha: "2026-11-26T18:45:00.000Z"
  },
  {
    id: "p4", autorId: "u2", nombre: "Luna", tipo: "gato", estado: "encontrado",
    zona: "Villa Crespo, CABA",
    descripcion: "Gatita negra muy chiquita, apareció en el patio de casa. Está bien cuidada.",
    fotos: [], fecha: "2026-11-25T09:15:00.000Z"
  },
  {
    id: "p5", autorId: "u1", nombre: "Rocky", tipo: "perro", estado: "perdido",
    zona: "Belgrano, CABA",
    descripcion: "Labrador dorado, 5 años. Responde a su nombre. Tiene chapita con teléfono.",
    fotos: [], fecha: "2026-11-24T20:00:00.000Z"
  }
];

