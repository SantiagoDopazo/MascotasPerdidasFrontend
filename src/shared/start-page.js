export const SERVICE_READY = "mascotas.servicioDisponible";

// Se ejecuta en el head para elegir la vista antes del primer render.
export function markServiceCheck(key) {
  try {
    if (sessionStorage.getItem(key) === "1") return;
  } catch {
    // Con almacenamiento bloqueado se vuelve a comprobar el servicio.
  }
  document.documentElement.classList.add("checking-service");
}

async function checkService() {
  const response = await fetch("/health", {
    cache: "no-store", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(12000),
  });
  if (!response.ok || (await response.json())?.status !== "UP") throw new Error();

  try {
    sessionStorage.setItem(SERVICE_READY, "1");
  } catch {
    // La respuesta UP permite abrir esta vista aunque no se pueda guardar.
  }
}

export async function startPage(loadPage) {
  const root = document.documentElement;
  const title = document.getElementById("service-title");
  const message = document.getElementById("service-message");
  const retry = document.getElementById("service-retry");
  const connecting = title.textContent;

  async function openPage() {
    try {
      await loadPage();
      root.classList.remove("checking-service");
    } catch {
      root.classList.add("checking-service");
      title.textContent = "No se pudo abrir esta página";
      message.textContent = "Recargá la página para volver a intentarlo.";
      retry.textContent = "Recargar página";
      retry.onclick = () => location.reload();
      retry.hidden = false;
      retry.disabled = false;
    }
  }

  async function connect() {
    retry.disabled = true;
    title.textContent = connecting;
    message.textContent = "";
    try {
      await checkService();
    } catch {
      title.textContent = "Servicio temporalmente no disponible";
      message.textContent = "No pudimos conectar con Mascotas Perdidas. Volvé a intentar en un momento.";
      retry.hidden = false;
      retry.disabled = false;
      return;
    }
    await openPage();
  }

  if (root.classList.contains("checking-service")) {
    retry.onclick = connect;
    await connect();
  } else {
    await openPage();
  }
}
