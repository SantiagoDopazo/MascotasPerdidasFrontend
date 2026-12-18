import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { loadPublicationEdit, updatePublication } from "../publications/user-api.js";
import { convertirAJpg } from "../publications/create/photos.js";
import { internationalPhone } from "../publications/contact.js";

export default function EditPublication({ item, onDismiss, onSaved }) {
  const dialog = useRef(null);
  const picker = useRef(null);
  const [files, setFiles] = useState([]);
  const [original, setOriginal] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [stale, setStale] = useState(false);
  const photoCount = item.photos.length + files.length;

  function addPhotos(event) {
    const chosen = Array.from(event.target.files);
    event.target.value = "";
    if (chosen.length + photoCount > 10) {
      setError("La publicación admite hasta diez fotos en total.");
      return;
    }
    setError("");
    setFiles([...files, ...chosen]);
  }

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
    const phone = internationalPhone(fields.phone.value);
    if (fields.phone.value.trim() && !phone) {
      fields.phone.setCustomValidity("Ingresá el número con el código de país, por ejemplo +5491112345678.");
      fields.phone.reportValidity();
      return;
    }
    const changes = {
      revision: original.revision, title: fields.title.value.trim(), description: fields.description.value.trim(),
      contactPhone: phone, contactEmail: fields.email.value.trim() || null, contactPublic: fields.visibility.value === "public",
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
    {!original && <>
      {!error && <p role="status">Cargando los datos…</p>}
      {error && <p role="alert">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn btn-outline" onClick={() => dialog.current.close()}>Cerrar</button>
        {error && <button type="button" className="btn" onClick={() => {
          setError(""); setAttempt(value => value + 1);
        }}>Reintentar</button>}
      </div>
    </>}
    {original && <form onSubmit={save} onInput={() => setError("")}>
      <div className="edit-fields">
        <fieldset className="form-section" disabled={saving || stale}>
          <div className="form-group">
            <label htmlFor="edit-name">Nombre o título</label>
            <input id="edit-name" name="title" defaultValue={original.title} maxLength={150} required />
          </div>
          <div className="form-group">
            <label htmlFor="edit-description">Descripción</label>
            <textarea id="edit-description" name="description" rows={3} defaultValue={original.description} maxLength={2000} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-phone">Celular con código de país</label>
              <input id="edit-phone" name="phone" type="tel" autoComplete="tel" maxLength={40}
                defaultValue={original.contactPhone ?? ""} placeholder="+5491112345678"
                onInput={event => event.currentTarget.setCustomValidity("")} />
            </div>
            <div className="form-group">
              <label htmlFor="edit-email">Correo de contacto</label>
              <input id="edit-email" name="email" type="email" autoComplete="email" defaultValue={original.contactEmail ?? ""} maxLength={150} />
            </div>
          </div>
          {original.contact && <div className="form-group">
            <label htmlFor="edit-legacy">Contacto anterior</label>
            <input id="edit-legacy" name="legacy" defaultValue={original.contact} maxLength={150} />
          </div>}
          <fieldset className="choice-group">
            <legend>¿Quién puede ver tu contacto?</legend>
            <div className="publication-choices">
              <label><input type="radio" name="visibility" value="members" defaultChecked={!original.contactPublic} />
                Solo personas con sesión iniciada</label>
              <label><input type="radio" name="visibility" value="public" defaultChecked={original.contactPublic} />
                Cualquier persona</label>
            </div>
          </fieldset>
          {item.photos.length < 10 && <div className="form-group">
            <span className="form-label" role="status">Fotos ({photoCount} de 10)</span>
            <div className="photo-uploader">
              <input type="file" accept="image/*,.heic,.heif" ref={picker} onChange={addPhotos} multiple hidden />
              {files.map((file, i) => <div className="edit-photo" key={i}>
                <span title={file.name}>{file.name}</span>
                <button type="button" className="btn btn-outline btn-sm" aria-label={"Quitar " + file.name}
                  onClick={() => { setFiles(files.filter((_, index) => index !== i)); setError(""); }}>Quitar</button>
              </div>)}
              {photoCount < 10 && <button type="button" className="btn btn-outline btn-sm"
                onClick={() => picker.current.click()}>Agregar fotos</button>}
            </div>
          </div>}
        </fieldset>
      </div>
      <div className="edit-footer">
        {error && <p role="alert">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-outline" disabled={saving} onClick={() => dialog.current.close()}>Cancelar</button>
          <button className="btn" disabled={saving || stale}>{saving ? "Guardando…" : "Guardar cambios"}</button>
        </div>
      </div>
    </form>}
  </dialog>;
}

