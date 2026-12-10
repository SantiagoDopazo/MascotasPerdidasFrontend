export function contactLink(value) {
  const contact = value?.trim();
  if (!contact) return null;

  const email = /^([^\s@<>,;:"\\]+)@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i.exec(contact);
  if (email) {
    return { href: "mailto:" + encodeURIComponent(email[1]) + "@" + email[2], label: "Enviar email" };
  }

  const number = contact.replace(/[\s().-]/g, "");
  if (/^(?:\+|00)[1-9]\d{7,14}$/.test(number)) {
    return { href: "https://wa.me/" + number.replace(/^(?:\+|00)/, ""), label: "Abrir WhatsApp" };
  }
  return null;
}
