export const SESSION = "mascotas.auth";

// La cabecera también ejecuta esta función mientras se analiza el HTML.
export function readSession(key) {
  try {
    const stored = localStorage.getItem(key);
    const previous = sessionStorage.getItem(key);
    const auth = JSON.parse(stored ?? previous);
    if (previous !== null) {
      if (stored === null && auth?.token && auth.user) localStorage.setItem(key, previous);
      sessionStorage.removeItem(key);
    }
    return auth?.token && auth.user ? auth : null;
  } catch {
    return null;
  }
}

export function storeSession(auth) {
  // null marca la salida para que otra pestaña no restaure una sesión anterior.
  localStorage.setItem(SESSION, JSON.stringify(auth));
  sessionStorage.removeItem(SESSION);
}
