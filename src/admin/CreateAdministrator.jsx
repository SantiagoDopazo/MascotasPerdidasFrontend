import { useState } from "react";
import { authenticated } from "../auth/session.js";
import { errorDeAlta } from "../auth/field-error.js";

export default function CreateAdministrator() {
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (saving) return;
    const { username, email, password } = form.elements;
    const errors = {};
    for (const input of [username, email, password]) {
      const message = errorDeAlta(input);
      if (message) errors[input.name] = message;
    }
    setFieldErrors(errors);
    const [firstInvalid] = Object.keys(errors);
    if (firstInvalid) {
      requestAnimationFrame(() => form.elements[firstInvalid].focus());
      return;
    }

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
    const input = event.target;
    if (fieldErrors[input.name]) {
      const message = errorDeAlta(input);
      setFieldErrors(current => ({ ...current, [input.name]: message }));
    }
    setError(null);
    setSuccess("");
  }

  return <>
    <h1>Crear administrador</h1>
    <p>La nueva cuenta podrá moderar reportes, gestionar zonas y crear otros administradores.</p>
    <form className="auth-form admin-account-form" noValidate onSubmit={submit} onInput={edit}>
      <div className="form-group">
        <label htmlFor="admin-username">Nombre de usuario</label>
        <input id="admin-username" name="username" autoComplete="section-newadmin username" required
          minLength={3} maxLength={30} readOnly={saving} aria-invalid={Boolean(fieldErrors.username)}
          aria-describedby="admin-username-hint admin-username-error" />
        <small id="admin-username-hint">Entre 3 y 30 caracteres.</small>
        <small className="form-error" id="admin-username-error">{fieldErrors.username}</small>
      </div>
      <div className="form-group">
        <label htmlFor="admin-email">Email</label>
        <input id="admin-email" name="email" type="email" autoComplete="section-newadmin email" required
          maxLength={150} readOnly={saving} aria-invalid={Boolean(fieldErrors.email)} aria-describedby="admin-email-error" />
        <small className="form-error" id="admin-email-error">{fieldErrors.email}</small>
      </div>
      <div className="form-group">
        <label htmlFor="admin-password">Contraseña</label>
        <div className="password-field">
          <input id="admin-password" name="password" type={visible ? "text" : "password"} required
            autoComplete="section-newadmin new-password" minLength={8} maxLength={72} readOnly={saving}
            aria-invalid={Boolean(fieldErrors.password)} aria-describedby="admin-password-hint admin-password-error" />
          <button type="button" className="toggle-password" aria-controls="admin-password"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setVisible(!visible)}>
            {visible ? "Ocultar" : "Mostrar"}
          </button>
        </div>
        <small id="admin-password-hint">Entre 8 y 72 caracteres.</small>
        <small className="form-error" id="admin-password-error">{fieldErrors.password}</small>
      </div>
      <button className="btn" disabled={saving} type="submit">{saving ? "Creando cuenta…" : "Crear administrador"}</button>
      <div role="alert" className="form-message form-message-error">{error?.message}
        {error?.status === 401 && <> <a href="login.html?volver=administracion.html%3Fvista%3Dadministradores">Iniciar sesión</a></>}
      </div>
      <div role="status" className="form-message">{success}</div>
    </form>
  </>;
}

