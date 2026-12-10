export function startPage(loadPage) {
  const title = document.getElementById("service-title");
  const message = document.getElementById("service-message");
  const retry = document.getElementById("service-retry");
  const connecting = title.textContent;

  async function check() {
    retry.disabled = true;
    title.textContent = connecting;
    message.textContent = "";
    try {
      const response = await fetch("/api/public/health", {
        cache: "no-store", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(12000),
      });
      if (!response.ok || (await response.json())?.status !== "UP") throw new Error();
    } catch {
      title.textContent = "Servicio temporalmente no disponible";
      message.textContent = "No pudimos conectar con Mascotas Perdidas. Volvé a intentar en un momento.";
      retry.hidden = false;
      retry.disabled = false;
      return;
    }

    try {
      await loadPage();
      document.documentElement.classList.remove("checking-service");
    } catch {
      title.textContent = "No se pudo abrir esta página";
      message.textContent = "Recargá la página para volver a intentarlo.";
      retry.textContent = "Recargar página";
      retry.onclick = () => location.reload();
      retry.hidden = false;
      retry.disabled = false;
    }
  }

  retry.onclick = check;
  check();
}
