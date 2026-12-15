import { confirmarCorreo } from "./session.js";

const token = new URLSearchParams(location.hash.slice(1)).get("token");
const status = document.getElementById("confirmation-status");
const button = document.getElementById("confirm");
const login = document.querySelector(".auth-switch a");
if (!token) {
  button.hidden = true;
  status.textContent = "Abrí el enlace que recibiste por correo. Podés pedir uno nuevo desde Iniciar sesión.";
}

button.addEventListener("click", async () => {
  button.disabled = true;
  try {
    await confirmarCorreo(token);
    history.replaceState(null, "", location.pathname);
    status.textContent = "Confirmaste tu correo y se creó tu cuenta. Ya podés iniciar sesión.";
    button.hidden = true;
    login.focus();
  } catch (error) {
    status.textContent = error.message;
    if ([400, 409].includes(error.status)) {
      button.hidden = true;
      document.getElementById("new-registration").hidden = false;
      login.focus();
    } else {
      button.disabled = false;
    }
  }
});

