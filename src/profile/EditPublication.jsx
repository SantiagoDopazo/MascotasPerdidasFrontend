import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { loadPublicationEdit, updatePublication } from "../publications/user-api.js";
import { convertirAJpg } from "../publications/create/photos.js";
import { internationalPhone } from "../publications/contact.js";

export default function EditPublication({ item, onDismiss, onSaved }) {
  const dialog = useRef(null);
  const [original, setOriginal] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [stale, setStale] = useState(false);
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    loadPublicationEdit(item.id, abort.signal).then(data => {
      if (!abort.signal.aborted) setOriginal(data);
    }).catch(err => { if (!abort.signal.aborted) setError(err.message); });
    return () => abort.abort();
  }, [item.id, attempt]);

  async function save(event) {
    event.preventDefault();
    if (saving || stale) return;
    const fields = event.currentTarget.elements;
    const files = Array.from(fields.photos?.files ?? []);
    if (files.length + item.photos.length > 10) {
      setError("La publicación admite hasta diez fotos en total.");
      fields.photos.focus();
      return;
    }
    const phone = internationalPhone(fields.phone.value);
    if (fields.phone.value.trim() && !phone) {
      fields.phone.setCustomValidity("Ingresá el número con el código de país, por ejemplo +5491112345678.");
      fields.phone.reportValidity();
      return;
    }
    const changes = {
      revision: original.revision, title: fields.title.value.trim(), description: fields.description.value.trim(),
      contactPhone: phone, contactEmail: fields.email.value.trim() || null, contactPublic: fields.visible.checked,
      contact: fields.legacy?.value.trim() || null
    };
    if (!changes.title || !changes.description) {
      setError("El nombre y la descripción deben tener texto.");
      (changes.title ? fields.description : fields.title).focus();
      return;
    }
    setError("");
    setSaving(true);
    try {
      const photos = [];
      for (const file of files) photos.push(await convertirAJpg(file));
      await updatePublication(item.id, changes, photos);
      onSaved();
    } catch (err) {
      if ([403, 404, 409].includes(err.status)) {
        setStale(true);
        setError("El aviso cambió o ya no admite edición. Cerrá esta ventana y volvé a abrirlo desde tu perfil.");
      } else {
        setError(err.message);
      }
      setSaving(false);
    }
  }

  return <dialog ref={dialog} className="dialog profile-confirm edit-publication" aria-labelledby="edit-title"
    onCancel={event => { if (saving) event.preventDefault(); }} onClose={onDismiss}>
    <h2 id="edit-title">Editar aviso</h2>
    {!original && !error && <p role="status">Cargando los datos…</p>}
    {error && <p role="alert">{error}</p>}
    {!original && error && <button className="btn btn-outline" onClick={() => {
      setError(""); setAttempt(value => value + 1);
    }}>Reintentar</button>}
    {original && <form onSubmit={save}>
      <fieldset disabled={saving || stale}>
        <label>Nombre o título<input name="title" defaultValue={original.title} maxLength={150} required /></label>
        <label>Descripción<textarea name="description" defaultValue={original.description} maxLength={2000} required /></label>
        <label>Celular con código de país<input name="phone" type="tel" maxLength={40}
          defaultValue={original.contactPhone ?? ""} placeholder="+5491112345678"
          onInput={event => event.currentTarget.setCustomValidity("")} /></label>
        <label>Correo de contacto<input name="email" type="email" defaultValue={original.contactEmail ?? ""} maxLength={150} /></label>
        {original.contact && <label>Contacto anterior<input name="legacy" defaultValue={original.contact} maxLength={150} /></label>}
        <label><input type="checkbox" name="visible" defaultChecked={original.contactPublic} /> Mostrar el contacto también a visitantes</label>
        {item.photos.length < 10 && <label>Agregar fotos ({item.photos.length} de 10 en el aviso)
          <input type="file" accept="image/*,.heic,.heif" name="photos" multiple />
        </label>}
      </fieldset>
      <div className="dialog-actions">
        <button type="button" className="btn btn-outline" disabled={saving} onClick={() => dialog.current.close()}>Cancelar</button>
        <button className="btn" disabled={saving || stale}>{saving ? "Guardando…" : "Guardar cambios"}</button>
      </div>
    </form>}
    {!original && <button type="button" className="btn btn-outline" onClick={() => dialog.current.close()}>Cerrar</button>}
  </dialog>;
}
