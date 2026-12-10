import { useState } from "react";
import { authenticated } from "../auth/session.js";

function validate(input) {
  let message = "";
  if (input.name === "username" && input.value.trim().length < 3) {
    message = "Ingresá un nombre de usuario de al menos 3 caracteres.";
  }
  if (input.name === "password") {
    if (!input.value.trim()) message = "Ingresá una contraseña.";
    else if (new TextEncoder().encode(input.value).length > 72) {
      message = "Acortá la contraseña. Con tildes o emojis, el límite puede ser menor a 72 caracteres.";
    }
  }
  input.setCustomValidity(message);
}

export default function CreateAdministrator() {
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (saving) return;
    const { username, email, password } = form.elements;
    validate(username);
    validate(password);
    if (!form.reportValidity()) return;

    setSaving(true);
    setSuccess("");
    setError(null);
    try {
      const account = await authenticated("/api/admin/administrators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.value.trim(), email: email.value.trim(), password: password.value }),
      }, {
        400: "Revisá el nombre de usuario, el email y la longitud de la contraseña.",
        403: "Necesitás permisos de administración para crear esta cuenta.",
        409: "El email o el nombre de usuario ya está registrado.",
      });
      form.reset();
      setVisible(false);
      setSuccess(`Se creó la cuenta de administrador de ${account.username}.`);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  function edit(event) {
    validate(event.target);
    setError(null);
    setSuccess("");
  }

  return <>
    <h1>Crear administrador</h1>
    <p>La nueva cuenta podrá moderar reportes, gestionar zonas y crear otros administradores.</p>
    <form className="auth-form admin-account-form" onSubmit={submit} onInput={edit}>
      <div className="form-group">
        <label htmlFor="admin-username">Nombre de usuario</label>
        <input id="admin-username" name="username" autoComplete="section-newadmin username" required
          minLength={3} maxLength={30} readOnly={saving} aria-describedby="admin-username-hint" />
        <small id="admin-username-hint">Entre 3 y 30 caracteres.</small>
      </div>
      <div className="form-group">
        <label htmlFor="admin-email">Email</label>
        <input id="admin-email" name="email" type="email" autoComplete="section-newadmin email" required
          maxLength={150} readOnly={saving} />
      </div>
      <div className="form-group">
        <label htmlFor="admin-password">Contraseña</label>
        <div className="password-field">
          <input id="admin-password" name="password" type={visible ? "text" : "password"} required
            autoComplete="section-newadmin new-password" minLength={8} maxLength={72} readOnly={saving}
            aria-describedby="admin-password-hint" />
          <button type="button" className="toggle-password" aria-controls="admin-password"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setVisible(!visible)}>
            {visible ? "Ocultar" : "Mostrar"}
          </button>
        </div>
        <small id="admin-password-hint">Entre 8 y 72 caracteres.</small>
      </div>
      <button className="btn" disabled={saving} type="submit">{saving ? "Creando cuenta…" : "Crear administrador"}</button>
      <div role="alert" className="form-message form-message-error">{error?.message}
        {error?.status === 401 && <> <a href="login.html?volver=administracion.html%3Fvista%3Dadministradores">Iniciar sesión</a></>}
      </div>
      <div role="status" className="form-message">{success}</div>
    </form>
  </>;
}

