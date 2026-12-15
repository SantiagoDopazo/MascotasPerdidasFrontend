# MascotasPerdidas 🔍

Es una aplicación web que tiene como objetivo facilitar la búsqueda de perros y gatos perdidos, conectando a personas que buscan a sus mascotas con aquellas que encontraron o avistaron animales.

La plataforma funcionará como una red social donde los usuarios podrán publicar mascotas perdidas o encontradas, consultar publicaciones de otras personas y colaborar para reunir a los animales con sus dueños.

## Ejecutar el frontend en local

### 1. Preparar el entorno

Instalá Git y Node.js 22.12 o posterior de la serie 22. El proyecto usa Yarn
Classic 1.22.22. Si tenés Corepack, ejecutá `corepack enable` para habilitar Yarn.
Desde la carpeta del proyecto podés verificar las versiones con `node --version`
y `yarn --version`.

### 2. Descargar e instalar

```sh
git clone https://github.com/SantiagoDopazo/MascotasPerdidasFrontend.git
cd MascotasPerdidasFrontend
yarn install --frozen-lockfile
```

### 3. Ejecutar y verificar

Iniciá Spring Boot siguiendo el [README del backend](https://github.com/SantiagoDopazo/MascotasPerdidasBackend#readme).
Por defecto Vite reenvía las consultas de `/api` y `/health` a `http://127.0.0.1:8080`.
Si el backend usa otro puerto, definí la variable de entorno `BACKEND_URL`
antes de iniciar Vite.

En otra terminal, desde la raíz del frontend, ejecutá:

```sh
yarn dev
```

Abrí la dirección que imprime Vite (por defecto [localhost:5173](http://localhost:5173)).
Abrí la pestaña **Publicaciones** y filtrá por zona, tipo de animal, situación o fecha del hecho
y abrí una tarjeta para ver el detalle. Si cargaste las seeds del backend, podés probar
con la zona **Almagro**. Detené Vite con `Ctrl + C`.

El registro, el inicio de sesión, el perfil y las publicaciones usan la API.
Para publicar con fotos, el backend debe incluir la migración V2 de imágenes y la
carga multipart en `POST /api/user/publications`. Después de publicar, el aviso
aparece en el listado público y en **Mis publicaciones**. Los avisos guardados con
la versión local se recuperan desde el perfil en el navegador original, usando el mismo email.

Para probar la compilación de producción, ejecutá `yarn build` y luego
`yarn preview`. Vite genera los archivos en `dist/`. Al servir esa carpeta
en otro servidor, reenviá `/api/*` y `/health` al backend. En el sitio estático
de Render, agregá una regla **Rewrite** desde `/health` hacia
`https://mascotasperdidasbackend.onrender.com/health` antes de cualquier regla general.

Al abrir la web, el frontend consulta `GET /health` antes de iniciar la vista
solicitada. Al recibir `{"status":"UP"}`, recuerda el resultado en `sessionStorage`
para que navegar y recargar en la misma pestaña no repitan la consulta. Si falla,
muestra un aviso y permite reintentar en la misma dirección.

## Funcionalidades principales

- Buscar avisos en lista o mapa. Los filtros se aplican al cambiarlos y el mapa muestra los resultados de la página actual.
- Abrir el detalle de una mascota, recorrer sus fotos y compartir el enlace por WhatsApp o copiarlo.
- Registrarse e iniciar sesión para publicar con fotos y elegir el lugar del hecho en el mapa.
- Consultar los avisos propios y cerrarlos desde el perfil. Los avisos cerrados dejan de aparecer en el listado público.
- El botón **Ver similares** aparece solo en **Mi perfil → Mis publicaciones**, en avisos activos, visibles y con fotos subidas a la app.
  Abre `similares.html?id={id}`, que lista los avisos con fotos más parecidas, de la más parecida a la menos parecida.

### Búsqueda por parecido: contrato con el backend

La página consulta `GET /api/public/publications/{id}/similar`. El backend genera los embeddings de las fotos
con el servicio de IA (`pet-identification`, `POST /api/pets/embedding`) y busca las fotos más parecidas con pgvector.
Se comparan avisos públicos de la misma especie y situación opuesta (perdido con encontrado).
La respuesta es un arreglo ordenado por parecido, con un elemento por publicación.

```json
[
  {
    "id": 12,
    "title": "Gata tricolor en Almagro",
    "type": "FOUND",
    "species": "CAT",
    "zone": "Almagro",
    "date": "2026-12-01",
    "coverUrl": "/api/public/photos/...",
    "photoUrl": "/api/public/photos/...",
    "similarity": 0.93
  }
]
```

- `similarity` va de 0 a 1 (similitud del coseno normalizada, igual que `pet_comparison.py`). Si en su lugar se envía
  `distance` (distancia de coseno de pgvector, de 0 a 2), el frontend la convierte.
- `photoUrl` es opcional: la foto que más se parece. Si falta, se muestra `coverUrl`.
- El 202 permite mostrar resultados parciales y consultar de nuevo mientras se analizan fotos.
  El 200 indica que terminó la búsqueda. El 404 corresponde a avisos que no están disponibles,
  el 422 a fotos sin detección y el 503 a una falla temporal del servicio.

## Equipo

* Franco Pacheco
* Gastón Ramirez
* Aylén Chalco
* Julián Fajardo
* Melina Loza Flores
* Santiago Agustin Dopazo

**Materia:** Diseño de Sistemas  
**Año:** 2026

