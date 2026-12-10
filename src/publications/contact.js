export function emailLink(value) {
  const email = /^([^\s@<>,;:"\\]+)@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i.exec(value?.trim() || "");
  return email && { href: "mailto:" + encodeURIComponent(email[1]) + "@" + email[2], label: "Enviar email" };
}

export function internationalPhone(value) {
  const number = value?.trim().replace(/[\s().-]/g, "").replace(/^00/, "+");
  return /^\+[1-9]\d{7,14}$/.test(number || "") ? number : null;
}

export function contactLink(value) {
  const number = internationalPhone(value);
  return number
    ? { href: "https://wa.me/" + number.slice(1), label: "Abrir WhatsApp" }
    : emailLink(value);
}

export function phoneForCountry(value, country, prefix) {
  let digits = value.trim().replace(/[\s().-]/g, "");
  if (!digits) return null;
  if (digits.startsWith("+") || digits.startsWith("00")) {
    const number = internationalPhone(digits);
    return number?.startsWith(prefix) ? number : null;
  }
  if (!/^\d+$/.test(digits)) return null;
  if (country === "AR") {
    // También admite el número internacional pegado sin el signo +.
    digits = digits.replace(/^54(?=9?\d{10}$)/, "").replace(/^0/, "");
    if (/^\d{10}$/.test(digits)) digits = "9" + digits;
    if (!/^9\d{10}$/.test(digits)) return null;
  }
  return internationalPhone(prefix + digits);
}
